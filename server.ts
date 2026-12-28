import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import compression from 'compression';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import {
  LOCKED_OWNER_EMAIL,
  OWNER_CREDENTIALS_EPOCH,
  createInitialSeed,
  ensureLockedOwnerAdmin,
  getEnvAdminPassword,
  hashPassword,
  promoteDueScheduledBlogs,
  readDb,
  sha256,
  toPublicAdmin,
  verifyPassword,
  writeDb,
} from './server/store.ts';
import type { AdminUserRecord } from './server/store.ts';
import { isSafeUrlOrPath, sanitizePlainText, sanitizeServerHtml } from './server/sanitize.ts';
import { isValidSlug, slugify } from './src/utils/seoHelpers.ts';
import { COURSES, FAQS, UNIVERSITIES } from './src/data/manipalData.ts';
import type { BlogPost, BlogStatus, LeadRecord, MediaAsset } from './src/types/cms.ts';

dotenv.config();

const SERVER_STARTED_AT = Date.now();
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const UPLOAD_ROOT = path.resolve(process.cwd(), 'public', 'uploads', 'media');
fs.mkdirSync(UPLOAD_ROOT, { recursive: true });

function normalizeSupabaseProjectUrl(raw: string | undefined, fallback: string): string {
  const val = (raw || '').trim();
  if (!val) return fallback;
  const dashboardMatch = val.match(/supabase\.com\/dashboard\/project\/([a-z0-9]+)/i);
  if (dashboardMatch) {
    return `https://${dashboardMatch[1]}.supabase.co`;
  }
  return val.replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '') || fallback;
}

const DEFAULT_SUPABASE_PROJECT = 'https://alczjjbvtiepelkttarr.supabase.co';
const SUPABASE_URL = normalizeSupabaseProjectUrl(
  process.env.VITE_SUPABASE_URL || process.env.SUPABASE_API_URL,
  DEFAULT_SUPABASE_PROJECT
);
const SUPABASE_API_URL = `${SUPABASE_URL}/rest/v1/`;
const SUPABASE_PUBLISHABLE_KEY =
  process.env.SUPABASE_API_KEY?.trim() ||
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ||
  'sb_publishable_CMtwh5gv9WGvOSKlpUylcg_jlr52Rn9';
const SUPABASE_TABLE_NAME = process.env.SUPABASE_TABLE_NAME?.trim() || 'leads';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';

function getServerSupabaseClient() {
  const key = SUPABASE_SERVICE_ROLE_KEY || SUPABASE_PUBLISHABLE_KEY;
  return createClient(SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// Bounded per-IP sliding window rate limiter with stale entry pruning
function createRateLimiter(windowMs: number, maxRequests: number) {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  return function check(ip: string): boolean {
    const now = Date.now();
    if (buckets.size > 500) {
      for (const [k, v] of buckets.entries()) {
        if (v.resetAt <= now) buckets.delete(k);
      }
    }
    const entry = buckets.get(ip);
    if (!entry || entry.resetAt <= now) {
      buckets.set(ip, { count: 1, resetAt: now + windowMs });
      return true;
    }
    if (entry.count >= maxRequests) return false;
    entry.count += 1;
    return true;
  };
}

const checkLoginRateLimit = createRateLimiter(15 * 60_000, 25);
const checkLeadRateLimit = createRateLimiter(15 * 60_000, 15);
const checkUploadRateLimit = createRateLimiter(15 * 60_000, 60);

function asyncHandler(
  fn: (req: AuthedRequest, res: Response, next: NextFunction) => unknown
) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function hasValidImageMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.byteLength < 12) return false;
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/gif') {
    const sig = buffer.subarray(0, 6).toString('ascii');
    return sig === 'GIF87a' || sig === 'GIF89a';
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

const SESSION_COOKIE_NAME = 'om_cms_session';
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  if (!header) return {};
  const result: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > -1) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      result[k] = v;
    }
  }
  return result;
}

function getRequestToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    const tok = auth.slice(7).trim();
    if (tok) return tok;
  }
  const cookies = parseCookies(req);
  return cookies[SESSION_COOKIE_NAME] || null;
}

function setSessionCookie(res: Response, rawToken: string, req: Request): void {
  const isSecure = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.cookie(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: isSecure ? 'none' : 'lax',
    secure: isSecure,
    partitioned: isSecure,
    maxAge: SESSION_TTL_MS,
    path: '/',
  });
}

function clearSessionCookie(res: Response, req: Request): void {
  const isSecure = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: isSecure ? 'none' : 'lax',
    secure: isSecure,
    partitioned: isSecure,
    path: '/',
  });
}

interface AuthedRequest extends Request {
  adminUser?: AdminUserRecord;
  sessionTokenHash?: string;
}

function resolveSessionAdmin(req: Request): { user: AdminUserRecord; tokenHash: string } | null {
  const token = getRequestToken(req);
  if (!token) return null;
  const tokenHash = sha256(token);
  const db = readDb();
  const now = Date.now();

  const validSessions = db.sessions.filter((s) => new Date(s.expiresAt).getTime() > now);
  if (validSessions.length !== db.sessions.length) {
    db.sessions = validSessions;
    writeDb(db);
  }

  const session = db.sessions.find((s) => s.tokenHash === tokenHash);
  if (!session) return null;

  const user = db.admins.find(
    (a) => a.id === session.adminId && a.email.trim().toLowerCase() === LOCKED_OWNER_EMAIL
  );
  if (!user) return null;
  return { user, tokenHash };
}

function requireCsrfOnCookieMutations(req: Request, res: Response, next: NextFunction): void {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    next();
    return;
  }

  // Verify Origin (or Referer fallback) against current host
  const reqHost = (req.headers['x-forwarded-host'] as string) || req.get('host') || '';
  const originHeader = req.headers.origin;
  if (originHeader) {
    try {
      const originHost = new URL(originHeader).host;
      if (reqHost && originHost !== reqHost) {
        res.status(403).json({ error: 'Cross-origin mutation rejected.' });
        return;
      }
    } catch {
      res.status(403).json({ error: 'Invalid request origin.' });
      return;
    }
  } else if (req.headers.referer) {
    try {
      const refHost = new URL(req.headers.referer).host;
      if (reqHost && refHost !== reqHost) {
        res.status(403).json({ error: 'Cross-origin referer rejected.' });
        return;
      }
    } catch {
      res.status(403).json({ error: 'Invalid request referer.' });
      return;
    }
  }

  // Require custom header on cookie-authenticated mutations
  const auth = req.headers.authorization;
  const hasBearer = Boolean(auth && auth.startsWith('Bearer ') && auth.slice(7).trim());
  const cookies = parseCookies(req);
  if (!hasBearer && cookies[SESSION_COOKIE_NAME]) {
    if (req.headers['x-requested-with'] !== 'XMLHttpRequest') {
      res.status(403).json({ error: 'Missing required CSRF verification header.' });
      return;
    }
  }
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const resolved = resolveSessionAdmin(req);
  if (!resolved) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  req.adminUser = resolved.user;
  req.sessionTokenHash = resolved.tokenHash;
  next();
}

function requireRoles(...roles: Array<'super_admin' | 'editor' | 'author'>) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.adminUser || !roles.includes(req.adminUser.role)) {
      res.status(403).json({ error: 'Insufficient permissions for this action.' });
      return;
    }
    next();
  };
}

function createSessionForAdmin(adminId: string): string {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = sha256(rawToken);
  const db = readDb();
  const now = new Date();
  db.sessions = db.sessions
    .filter((s) => new Date(s.expiresAt).getTime() > now.getTime())
    .slice(-30);
  db.sessions.push({
    tokenHash,
    adminId,
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + SESSION_TTL_MS).toISOString(),
  });
  writeDb(db);
  return rawToken;
}

async function syncSingleAdminToSupabase(admin: AdminUserRecord): Promise<void> {
  if (!SUPABASE_SERVICE_ROLE_KEY) return;
  try {
    const supa = getServerSupabaseClient();
    await supa.from('websites').upsert([{ website_id: 'manipal' }], { onConflict: 'website_id' });
    const emailLower = admin.email.trim().toLowerCase();
    const updatePayload = {
      name: admin.name,
      role: 'super_admin',
      password_hash: admin.passwordHash,
      password_salt: admin.passwordSalt,
      recovery_hash: admin.recoveryHash,
      created_at: admin.createdAt,
    };

    const { data: existingRows } = await supa
      .from('blog_admins')
      .select('id, email')
      .eq('website_id', 'manipal')
      .eq('email', emailLower)
      .limit(1);

    if (existingRows && existingRows.length > 0) {
      const { error: updErr } = await supa
        .from('blog_admins')
        .update(updatePayload)
        .eq('website_id', 'manipal')
        .eq('email', emailLower);
      if (!updErr) return;
    }

    const fullRow = {
      id: admin.id,
      website_id: 'manipal',
      email: emailLower,
      ...updatePayload,
    };
    const { error } = await supa.from('blog_admins').upsert([fullRow], { onConflict: 'id' });
    if (error) {
      await supa
        .from('blog_admins')
        .upsert([{ website_id: 'manipal', email: emailLower, role: 'super_admin' }]);
    }
  } catch {
    // Non-blocking cloud admin sync
  }
}

let lastAdminHydrationAt = 0;
let activeAdminHydration: Promise<void> | null = null;

async function hydrateSingleAdminFromSupabase(
  db: ReturnType<typeof readDb>,
  force = false
): Promise<void> {
  ensureLockedOwnerAdmin(db);
  if (!SUPABASE_SERVICE_ROLE_KEY) return;
  const now = Date.now();
  if (!force && now - lastAdminHydrationAt < 60_000) {
    return;
  }
  if (activeAdminHydration) {
    await Promise.race([
      activeAdminHydration,
      new Promise<void>((resolve) => setTimeout(resolve, 2500)),
    ]);
    return;
  }
  const existing = db.admins.find((a) => a.email.trim().toLowerCase() === LOCKED_OWNER_EMAIL);
  if (!existing) return;

  activeAdminHydration = (async () => {

  try {
    const supa = getServerSupabaseClient();
    const { data, error } = await supa
      .from('blog_admins')
      .select('*')
      .eq('website_id', 'manipal')
      .eq('email', LOCKED_OWNER_EMAIL)
      .limit(1);
    if (error) return;
    if (!data || data.length === 0) {
      await syncSingleAdminToSupabase(existing);
      return;
    }
    const row = data[0] as Record<string, unknown>;
    const epochMs = Date.parse(OWNER_CREDENTIALS_EPOCH);
    const rowCreatedMs =
      typeof row.created_at === 'string' ? Date.parse(row.created_at) : Number.NaN;

    if (Number.isNaN(rowCreatedMs) || rowCreatedMs < epochMs) {
      // Upgrade stale pre-lock Supabase row to current locked owner credentials once
      await syncSingleAdminToSupabase(existing);
      return;
    }

    if (
      typeof row.email === 'string' &&
      row.email.trim().toLowerCase() === LOCKED_OWNER_EMAIL &&
      typeof row.password_hash === 'string' &&
      typeof row.password_salt === 'string' &&
      typeof row.recovery_hash === 'string' &&
      row.password_hash &&
      row.password_salt
    ) {
      if (!getEnvAdminPassword()) {
        existing.passwordHash = row.password_hash;
        existing.passwordSalt = row.password_salt;
        existing.recoveryHash = row.recovery_hash;
        existing.createdAt =
          typeof row.created_at === 'string' ? row.created_at : existing.createdAt;
        writeDb(db);
      }
    }
  } catch {
    // Non-blocking cloud admin hydrate
  } finally {
    lastAdminHydrationAt = Date.now();
    activeAdminHydration = null;
  }
  })();

  await Promise.race([
    activeAdminHydration,
    new Promise<void>((resolve) => setTimeout(resolve, 2500)),
  ]);
}

interface CloudSyncResult {
  synced: boolean;
  partialSchema?: boolean;
  reason?: string;
}

const CORE_META_REGEX = /\s*<!--OM_CMS_META:([A-Za-z0-9+/=]+)-->/g;
const SYSTEM_STATE_REGEX = /\s*<!--OM_CMS_STATE:([A-Za-z0-9+/=]+)-->/g;
const MEDIA_STATE_REGEX = /\s*<!--OM_CMS_MEDIA:([A-Za-z0-9+/=]+)-->/g;

const UUID_ANY_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function toSupabasePostUuid(rawId: string): string {
  const trimmed = String(rawId || '').trim();
  if (UUID_ANY_REGEX.test(trimmed)) return trimmed.toLowerCase();
  const hex = crypto.createHash('sha256').update(`om-manipal-post:${trimmed}`).digest('hex');
  return (
    hex.slice(0, 8) +
    '-' +
    hex.slice(8, 12) +
    '-4' +
    hex.slice(13, 16) +
    '-' +
    ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16) +
    hex.slice(17, 20) +
    '-' +
    hex.slice(20, 32)
  );
}

const SYSTEM_STATE_POST_ID = '__om_cms_state_manipal__';
const SYSTEM_STATE_UUID = toSupabasePostUuid(SYSTEM_STATE_POST_ID);
const SYSTEM_STATE_POST_SLUG = '__om-cms-system-state__';
const MEDIA_SENTINEL_ID_PREFIX = '__om_cms_media__';
const MEDIA_SENTINEL_SLUG_PREFIX = '__om-cms-media-';
const SEED_BLOG_IDS = new Set([
  'blog-online-manipal-degree-valid',
  'blog-prompt-mba',
  'blog-sales-mba',
  'blog-nirf-rankings',
  'blog-marketing-analytics',
]);

function isInternalSystemPostRow(id?: unknown, slug?: unknown): boolean {
  const idStr = typeof id === 'string' ? id.trim() : '';
  const slugStr = typeof slug === 'string' ? slug.trim().toLowerCase() : '';
  return (
    idStr === SYSTEM_STATE_POST_ID ||
    idStr.toLowerCase() === SYSTEM_STATE_UUID ||
    idStr.startsWith(MEDIA_SENTINEL_ID_PREFIX) ||
    slugStr === SYSTEM_STATE_POST_SLUG ||
    slugStr.startsWith(MEDIA_SENTINEL_SLUG_PREFIX)
  );
}

function addTombstone(list: string[], value: string, lower = false): boolean {
  const v = lower ? value.trim().toLowerCase() : value.trim();
  if (!v) return false;
  if (list.includes(v)) return false;
  list.push(v);
  if (list.length > 500) {
    list.splice(0, list.length - 500);
  }
  return true;
}

function removeTombstone(list: string[], value: string, lower = false): boolean {
  const v = lower ? value.trim().toLowerCase() : value.trim();
  const idx = list.indexOf(v);
  if (idx === -1) return false;
  list.splice(idx, 1);
  return true;
}

interface EncodedBlogMeta extends Partial<BlogPost> {
  originalId?: string;
}

function encodeBlogCoreMeta(blog: BlogPost): string {
  const cleanHtml = String(blog.contentHtml || '').replace(CORE_META_REGEX, '').trim();
  const payload: EncodedBlogMeta = {
    originalId: blog.id,
    featuredImage: blog.featuredImage || '',
    featuredImageAlt: blog.featuredImageAlt || '',
    featuredImageTitle: blog.featuredImageTitle || '',
    categoryId: blog.categoryId || '',
    categoryName: blog.categoryName || '',
    categorySlug: blog.categorySlug || '',
    tags: Array.isArray(blog.tags) ? blog.tags : [],
    authorId: blog.authorId || '',
    authorName: blog.authorName || '',
    ogTitle: blog.ogTitle || '',
    ogDescription: blog.ogDescription || '',
    ogImage: blog.ogImage || '',
    robots: blog.robots || 'index,follow',
    faqs: Array.isArray(blog.faqs) ? blog.faqs : [],
    ctaEnabled: Boolean(blog.ctaEnabled),
    ctaHeading: blog.ctaHeading || '',
    ctaDescription: blog.ctaDescription || '',
    ctaButtonText: blog.ctaButtonText || 'Apply Now',
    inlineFormEnabled: Boolean(blog.inlineFormEnabled),
    scheduledAt: blog.scheduledAt || null,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64');
  return `${cleanHtml}\n<!--OM_CMS_META:${encoded}-->`;
}

function extractBlogCoreMeta(rawContent: string): {
  html: string;
  meta: EncodedBlogMeta | null;
} {
  let meta: EncodedBlogMeta | null = null;
  const html = String(rawContent || '')
    .replace(CORE_META_REGEX, (_full, b64: string) => {
      try {
        const parsed = JSON.parse(Buffer.from(b64, 'base64').toString('utf8'));
        if (parsed && typeof parsed === 'object') {
          meta = parsed as EncodedBlogMeta;
        }
      } catch {
        // Ignore malformed metadata comment
      }
      return '';
    })
    .trim();
  return { html, meta };
}

interface CloudCmsSystemState {
  categories?: ReturnType<typeof readDb>['categories'];
  authors?: ReturnType<typeof readDb>['authors'];
  settings?: ReturnType<typeof readDb>['settings'];
  deletedBlogIds?: string[];
  deletedBlogSlugs?: string[];
  deletedMediaIds?: string[];
  seedInitialized?: boolean;
  stateUpdatedAt?: string;
}

function encodeCmsSystemState(db: ReturnType<typeof readDb>, stateUpdatedAt: string): string {
  const payload: CloudCmsSystemState = {
    categories: db.categories,
    authors: db.authors,
    settings: db.settings,
    deletedBlogIds: db.deletedBlogIds,
    deletedBlogSlugs: db.deletedBlogSlugs,
    deletedMediaIds: db.deletedMediaIds,
    seedInitialized: db.seedInitialized,
    stateUpdatedAt,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64');
  return `<!--OM_CMS_STATE:${encoded}-->`;
}

function extractCmsSystemState(rawContent: string): CloudCmsSystemState | null {
  let result: CloudCmsSystemState | null = null;
  String(rawContent || '').replace(SYSTEM_STATE_REGEX, (_full, b64: string) => {
    try {
      const parsed = JSON.parse(Buffer.from(b64, 'base64').toString('utf8'));
      if (parsed && typeof parsed === 'object') {
        result = parsed as CloudCmsSystemState;
      }
    } catch {
      // Ignore malformed state
    }
    return '';
  });
  return result;
}

function encodeMediaSentinel(asset: MediaAsset): string {
  const encoded = Buffer.from(JSON.stringify(asset), 'utf8').toString('base64');
  return `<!--OM_CMS_MEDIA:${encoded}-->`;
}

function extractMediaSentinel(rawContent: string): MediaAsset | null {
  let asset: MediaAsset | null = null;
  String(rawContent || '').replace(MEDIA_STATE_REGEX, (_full, b64: string) => {
    try {
      const parsed = JSON.parse(Buffer.from(b64, 'base64').toString('utf8'));
      if (parsed && typeof parsed === 'object' && typeof parsed.id === 'string' && typeof parsed.filename === 'string') {
        asset = parsed as MediaAsset;
      }
    } catch {
      // Ignore malformed media payload
    }
    return '';
  });
  return asset;
}

async function syncCmsSystemStateToSupabase(db: ReturnType<typeof readDb>): Promise<CloudSyncResult> {
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    return {
      synced: false,
      reason: 'SUPABASE_SERVICE_ROLE_KEY is not configured in server environment variables.',
    };
  }
  try {
    const supa = getServerSupabaseClient();
    await supa.from('websites').upsert([{ website_id: 'manipal' }], { onConflict: 'website_id' });
    const now = new Date().toISOString();
    const { error } = await supa.from('blog_posts').upsert(
      [
        {
          id: SYSTEM_STATE_UUID,
          website_id: 'manipal',
          title: 'CMS System State',
          slug: SYSTEM_STATE_POST_SLUG,
          excerpt: 'Internal CMS state & deletion registry',
          content: encodeCmsSystemState(db, now),
          status: 'draft',
          meta_title: 'CMS System State',
          meta_description: 'Internal CMS state',
          focus_keyword: '',
          canonical_url: '',
          published_at: null,
          updated_at: now,
        },
      ],
      { onConflict: 'id' }
    );
    if (error) return { synced: false, reason: error.message };
    return { synced: true };
  } catch (err) {
    return {
      synced: false,
      reason: err instanceof Error ? err.message : 'CMS state sync failed',
    };
  }
}

async function syncBlogToSupabaseIfPermitted(blog: BlogPost): Promise<CloudSyncResult> {
  if (isInternalSystemPostRow(blog.id, blog.slug)) {
    return { synced: false, reason: 'Reserved internal identifier.' };
  }
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    return {
      synced: false,
      reason: 'SUPABASE_SERVICE_ROLE_KEY is not configured in server environment variables.',
    };
  }
  try {
    const supa = getServerSupabaseClient();
    await supa.from('websites').upsert([{ website_id: 'manipal' }], { onConflict: 'website_id' });

    const remoteId = toSupabasePostUuid(blog.id);
    const encodedContent = encodeBlogCoreMeta(blog);
    const primaryKeyword =
      blog.focusKeyword
        .split(/[,;\n]+/)[0]
        ?.trim() || null;

    const fullRow = {
      id: remoteId,
      website_id: 'manipal',
      title: blog.title,
      slug: blog.slug,
      excerpt: blog.excerpt,
      content: encodedContent,
      featured_image_url: blog.featuredImage || null,
      featured_image_alt: blog.featuredImageAlt || null,
      featured_image_title: blog.featuredImageTitle || null,
      meta_title: blog.metaTitle,
      meta_description: blog.metaDescription,
      focus_keyword: blog.focusKeyword,
      primary_keyword: primaryKeyword,
      canonical_url: blog.canonicalUrl,
      robots: blog.robots,
      og_title: blog.ogTitle || null,
      og_description: blog.ogDescription || null,
      og_image: blog.ogImage || null,
      tags: blog.tags,
      faqs: blog.faqs,
      cta_enabled: blog.ctaEnabled,
      cta_title: blog.ctaHeading || null,
      cta_button_text: blog.ctaButtonText || null,
      cta_course: blog.categoryName || null,
      status: blog.status,
      scheduled_at: blog.scheduledAt,
      published_at: blog.publishedAt,
      updated_at: blog.updatedAt,
    };

    const { error: extErr } = await supa
      .from('blog_posts')
      .upsert([fullRow], { onConflict: 'id' });

    if (!extErr) {
      return { synced: true };
    }

    const { error: coreErr } = await supa.from('blog_posts').upsert(
      [
        {
          id: remoteId,
          website_id: 'manipal',
          title: blog.title,
          slug: blog.slug,
          excerpt: blog.excerpt,
          content: encodedContent,
          status: blog.status,
          meta_title: blog.metaTitle,
          meta_description: blog.metaDescription,
          focus_keyword: blog.focusKeyword,
          canonical_url: blog.canonicalUrl,
          published_at: blog.publishedAt,
          updated_at: blog.updatedAt,
        },
      ],
      { onConflict: 'id' }
    );
    if (!coreErr) {
      return {
        synced: true,
        partialSchema: true,
      };
    }

    return { synced: false, reason: coreErr.message || extErr.message };
  } catch (err) {
    return {
      synced: false,
      reason: err instanceof Error ? err.message : 'Supabase sync failed',
    };
  }
}

async function deleteBlogFromSupabaseIfPermitted(
  blogId: string,
  blogSlug?: string
): Promise<CloudSyncResult> {
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    return { synced: false, reason: 'SUPABASE_SERVICE_ROLE_KEY not configured.' };
  }
  try {
    const supa = getServerSupabaseClient();
    const mappedUuid = toSupabasePostUuid(blogId);
    const { error } = await supa
      .from('blog_posts')
      .delete()
      .eq('id', mappedUuid)
      .eq('website_id', 'manipal');
    if (UUID_ANY_REGEX.test(blogId) && blogId.toLowerCase() !== mappedUuid) {
      await supa
        .from('blog_posts')
        .delete()
        .eq('id', blogId)
        .eq('website_id', 'manipal');
    }
    if (blogSlug) {
      await supa
        .from('blog_posts')
        .delete()
        .eq('slug', blogSlug)
        .eq('website_id', 'manipal');
    }
    if (error) return { synced: false, reason: error.message };
    return { synced: true };
  } catch (err) {
    return {
      synced: false,
      reason: err instanceof Error ? err.message : 'Supabase delete failed',
    };
  }
}

const SUPABASE_STORAGE_BUCKET = 'blog-images';
const SUPABASE_STORAGE_PREFIX = 'manipal';

function getMimeTypeFromFilename(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  return 'image/jpeg';
}

function getPublicStorageUrl(filename: string): string {
  return `${SUPABASE_URL}/storage/v1/object/public/${SUPABASE_STORAGE_BUCKET}/${SUPABASE_STORAGE_PREFIX}/${filename}`;
}

async function uploadBufferToSupabaseStorage(
  filename: string,
  buffer: Buffer,
  mimeType: string
): Promise<{ ok: boolean; url?: string; reason?: string }> {
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    return { ok: false, reason: 'SUPABASE_SERVICE_ROLE_KEY not configured.' };
  }
  if (!/^[a-z0-9._-]+$/i.test(filename)) {
    return { ok: false, reason: 'Invalid storage filename.' };
  }
  try {
    const supa = getServerSupabaseClient();
    const objectPath = `${SUPABASE_STORAGE_PREFIX}/${filename}`;
    const { error } = await supa.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .upload(objectPath, buffer, {
        contentType: mimeType,
        cacheControl: '31536000',
        upsert: true,
      });
    if (error) {
      return { ok: false, reason: error.message };
    }
    return { ok: true, url: getPublicStorageUrl(filename) };
  } catch (err) {
    return {
      ok: false,
      reason: err instanceof Error ? err.message : 'Supabase Storage upload failed',
    };
  }
}

async function deleteFromSupabaseStorage(filename: string): Promise<void> {
  if (!SUPABASE_SERVICE_ROLE_KEY || !/^[a-z0-9._-]+$/i.test(filename)) return;
  try {
    const supa = getServerSupabaseClient();
    await supa.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .remove([`${SUPABASE_STORAGE_PREFIX}/${filename}`]);
  } catch {
    // Non-blocking storage cleanup
  }
}

let activeStorageMigration: Promise<void> | null = null;

function migrateLocalImagesToSupabaseStorageInBackground(): void {
  if (!SUPABASE_SERVICE_ROLE_KEY || activeStorageMigration) return;
  activeStorageMigration = (async () => {
    try {
      const db = readDb();
      const uploadedUrlByFilename = new Map<string, string>();
      const aistudioRoot = path.resolve(process.cwd(), 'public', 'assets', 'aistudio');

      const ensureUploadedFromLocalUrl = async (localUrl: string): Promise<string | null> => {
        if (!localUrl) return null;
        if (localUrl.startsWith(`${SUPABASE_URL}/storage/v1/object/public/`)) {
          return localUrl;
        }
        let diskPath = '';
        let filename = '';
        if (localUrl.startsWith('/uploads/media/')) {
          filename = localUrl.slice('/uploads/media/'.length).split('?')[0];
          if (!/^[a-z0-9._-]+$/i.test(filename)) return null;
          diskPath = path.resolve(UPLOAD_ROOT, filename);
          if (!diskPath.startsWith(UPLOAD_ROOT + path.sep)) return null;
        } else if (localUrl === '/assets/aistudio/Online_Manipal_UGC_Approval_Guide_d749a9dc.png') {
          filename = 'Online_Manipal_UGC_Approval_Guide_d749a9dc.png';
          diskPath = path.resolve(aistudioRoot, filename);
          if (!diskPath.startsWith(aistudioRoot + path.sep)) return null;
        } else {
          return null;
        }

        const cached = uploadedUrlByFilename.get(filename);
        if (cached) return cached;

        if (!fs.existsSync(diskPath)) return null;
        const buf = fs.readFileSync(diskPath);
        const up = await uploadBufferToSupabaseStorage(
          filename,
          buf,
          getMimeTypeFromFilename(filename)
        );
        if (up.ok && up.url) {
          uploadedUrlByFilename.set(filename, up.url);
          return up.url;
        }
        return null;
      };

      let dbChanged = false;
      const updatedBlogs: BlogPost[] = [];

      // 1. Migrate active blog featuredImage & ogImage URLs to permanent Supabase Storage CDN
      for (const blog of db.blogs) {
        if (isInternalSystemPostRow(blog.id, blog.slug)) continue;
        let blogChanged = false;
        const nextFeatured = await ensureUploadedFromLocalUrl(blog.featuredImage);
        if (nextFeatured && nextFeatured !== blog.featuredImage) {
          blog.featuredImage = nextFeatured;
          blogChanged = true;
        }
        if (
          !blog.ogImage ||
          blog.ogImage.startsWith('/src/assets/images/') ||
          blog.ogImage.startsWith('/uploads/media/') ||
          blog.ogImage === '/assets/aistudio/Online_Manipal_UGC_Approval_Guide_d749a9dc.png'
        ) {
          const nextOg =
            blog.ogImage && blog.ogImage.startsWith('/uploads/media/')
              ? await ensureUploadedFromLocalUrl(blog.ogImage)
              : nextFeatured || blog.featuredImage;
          if (nextOg && nextOg !== blog.ogImage) {
            blog.ogImage = nextOg;
            blogChanged = true;
          }
        }
        if (blogChanged) {
          blog.updatedAt = new Date().toISOString();
          updatedBlogs.push(blog);
          dbChanged = true;
        }
      }

      // 2. Migrate uploaded media library items so every asset lives permanently on Supabase Storage CDN
      for (const asset of db.media) {
        if (
          asset.url.startsWith('/uploads/media/') ||
          asset.url === '/assets/aistudio/Online_Manipal_UGC_Approval_Guide_d749a9dc.png'
        ) {
          const cdnUrl = await ensureUploadedFromLocalUrl(asset.url);
          if (cdnUrl && cdnUrl !== asset.url) {
            asset.url = cdnUrl;
            asset.dataUrl = undefined;
            dbChanged = true;
          }
        }
      }

      if (dbChanged) {
        writeDb(db);
        await Promise.all([
          ...updatedBlogs.map((b) => syncBlogToSupabaseIfPermitted(b)),
          syncCmsSystemStateToSupabase(db),
        ]);
      }
    } catch {
      // Non-blocking storage migration
    } finally {
      activeStorageMigration = null;
    }
  })();
}

async function syncMediaToSupabaseIfPermitted(asset: MediaAsset): Promise<CloudSyncResult> {
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    return {
      synced: false,
      reason: 'SUPABASE_SERVICE_ROLE_KEY is not configured in server environment variables.',
    };
  }
  if (asset.url.startsWith(`${SUPABASE_URL}/storage/v1/object/public/`)) {
    return { synced: true };
  }
  if (!asset.dataUrl) {
    return { synced: false, reason: 'Asset binary data exceeds inline cloud backup limit.' };
  }
  try {
    const supa = getServerSupabaseClient();
    const { error } = await supa.from('blog_media').upsert(
      [
        {
          id: asset.id,
          website_id: 'manipal',
          filename: asset.filename,
          url: asset.url,
          data_url: asset.dataUrl,
          alt: asset.alt,
          title: asset.title,
          mime_type: asset.mimeType,
          size_bytes: asset.sizeBytes,
          created_at: asset.createdAt,
        },
      ],
      { onConflict: 'id' }
    );
    if (!error) {
      return { synced: true };
    }

    // Automatic zero-SQL fallback: persist media in reserved blog_posts sentinel row with valid UUID
    await supa.from('websites').upsert([{ website_id: 'manipal' }], { onConflict: 'website_id' });
    const now = new Date().toISOString();
    const { error: fallbackErr } = await supa.from('blog_posts').upsert(
      [
        {
          id: toSupabasePostUuid(`${MEDIA_SENTINEL_ID_PREFIX}${asset.id}`),
          website_id: 'manipal',
          title: asset.filename,
          slug: `${MEDIA_SENTINEL_SLUG_PREFIX}${asset.id}`.toLowerCase(),
          excerpt: asset.url,
          content: encodeMediaSentinel(asset),
          status: 'draft',
          meta_title: asset.filename,
          meta_description: asset.alt || asset.title || asset.filename,
          focus_keyword: '',
          canonical_url: '',
          published_at: null,
          updated_at: asset.createdAt || now,
        },
      ],
      { onConflict: 'id' }
    );
    if (!fallbackErr) {
      return { synced: true, partialSchema: true };
    }
    return { synced: false, reason: fallbackErr.message || error.message };
  } catch (err) {
    return {
      synced: false,
      reason: err instanceof Error ? err.message : 'Media cloud sync failed',
    };
  }
}

async function deleteMediaFromSupabaseIfPermitted(mediaId: string): Promise<void> {
  if (!SUPABASE_SERVICE_ROLE_KEY) return;
  try {
    const supa = getServerSupabaseClient();
    const sentinelUuid = toSupabasePostUuid(`${MEDIA_SENTINEL_ID_PREFIX}${mediaId}`);
    const sentinelSlug = `${MEDIA_SENTINEL_SLUG_PREFIX}${mediaId}`.toLowerCase();
    await Promise.allSettled([
      supa.from('blog_media').delete().eq('id', mediaId).eq('website_id', 'manipal'),
      supa
        .from('blog_posts')
        .delete()
        .eq('id', sentinelUuid)
        .eq('website_id', 'manipal'),
      supa
        .from('blog_posts')
        .delete()
        .eq('slug', sentinelSlug)
        .eq('website_id', 'manipal'),
    ]);
  } catch {
    // Non-blocking
  }
}

function restoreMediaFileToDiskIfSafe(filename: string, dataUrl: string): boolean {
  if (!/^[a-z0-9._-]+$/i.test(filename)) return false;
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return false;
  const destPath = path.resolve(UPLOAD_ROOT, filename);
  if (!destPath.startsWith(UPLOAD_ROOT + path.sep)) return false;
  if (!fs.existsSync(destPath)) {
    fs.writeFileSync(destPath, Buffer.from(match[2], 'base64'));
  }
  return true;
}

let activeCmsHydration: Promise<void> | null = null;
let activeMediaHydration: Promise<void> | null = null;
let initialCmsHydrationDone = false;

async function awaitInitialHydration(maxWaitMs = 3000): Promise<void> {
  if (initialCmsHydrationDone) return;
  const p = activeCmsHydration || hydrateCmsFromSupabase();
  await Promise.race([
    p,
    new Promise<void>((resolve) => setTimeout(resolve, maxWaitMs)),
  ]);
}

function hydrateMediaSentinelsInBackground(): void {
  if (!SUPABASE_SERVICE_ROLE_KEY || activeMediaHydration) return;
  activeMediaHydration = (async () => {
    try {
      const supa = getServerSupabaseClient();
      const db = readDb();
      const deletedMediaSet = new Set(db.deletedMediaIds);
      const remoteMediaIds = new Set<string>();
      let changed = false;

      const registerHydratedAsset = (asset: MediaAsset) => {
        if (deletedMediaSet.has(asset.id)) {
          void deleteMediaFromSupabaseIfPermitted(asset.id);
          return;
        }
        remoteMediaIds.add(asset.id);
        let fileOnDisk = false;
        if (asset.url.startsWith('/uploads/media/') && /^[a-z0-9._-]+$/i.test(asset.filename)) {
          const diskPath = path.resolve(UPLOAD_ROOT, asset.filename);
          fileOnDisk = diskPath.startsWith(UPLOAD_ROOT + path.sep) && fs.existsSync(diskPath);
          if (!fileOnDisk && asset.dataUrl) {
            fileOnDisk = restoreMediaFileToDiskIfSafe(asset.filename, asset.dataUrl);
          }
        }
        const existingIdx = db.media.findIndex(
          (item) => item.id === asset.id || item.filename === asset.filename
        );
        // Avoid storing redundant multi-MB base64 dataUrl in cms-store.json when file is safely on disk
        const compactAsset: MediaAsset = fileOnDisk
          ? { ...asset, dataUrl: undefined }
          : asset;
        if (existingIdx === -1) {
          db.media.unshift(compactAsset);
          changed = true;
        } else if (fileOnDisk && db.media[existingIdx].dataUrl) {
          db.media[existingIdx].dataUrl = undefined;
          changed = true;
        } else if (!fileOnDisk && asset.dataUrl && !db.media[existingIdx].dataUrl) {
          db.media[existingIdx].dataUrl = asset.dataUrl;
          changed = true;
        }
      };

      // 1. Lightweight metadata-only scan of media sentinels (never downloads ~27MB unnecessarily)
      const { data: metaRows } = await supa
        .from('blog_posts')
        .select('id,slug,title,excerpt,updated_at')
        .eq('website_id', 'manipal')
        .like('slug', `${MEDIA_SENTINEL_SLUG_PREFIX}%`)
        .order('updated_at', { ascending: false })
        .limit(300);

      if (Array.isArray(metaRows)) {
        for (const rawMeta of metaRows) {
          const m = rawMeta as Record<string, unknown>;
          const mSlug = typeof m.slug === 'string' ? m.slug : '';
          const mFilename = typeof m.title === 'string' ? m.title : '';
          const mUrl = typeof m.excerpt === 'string' ? m.excerpt : '';
          const mId = mSlug.toLowerCase().startsWith(MEDIA_SENTINEL_SLUG_PREFIX)
            ? mSlug.slice(MEDIA_SENTINEL_SLUG_PREFIX.length)
            : '';
          if (!mFilename || !/^[a-z0-9._-]+$/i.test(mFilename)) continue;
          const diskPath = path.resolve(UPLOAD_ROOT, mFilename);
          const existsOnDisk =
            diskPath.startsWith(UPLOAD_ROOT + path.sep) && fs.existsSync(diskPath);
          if (mId && deletedMediaSet.has(mId)) {
            void deleteMediaFromSupabaseIfPermitted(mId);
            continue;
          }
          if (existsOnDisk) {
            if (mId) remoteMediaIds.add(mId);
            const existingIdx = db.media.findIndex(
              (item) => (mId && item.id === mId) || item.filename === mFilename
            );
            if (existingIdx === -1) {
              const stat = fs.statSync(diskPath);
              db.media.unshift({
                id: mId || `media-${crypto.createHash('sha1').update(mFilename).digest('hex').slice(0, 8)}`,
                filename: mFilename,
                url: mUrl.startsWith('/uploads/media/') ? mUrl : `/uploads/media/${mFilename}`,
                alt: mFilename.replace(/\.[^.]+$/, '').replace(/-/g, ' '),
                title: mFilename,
                mimeType: mFilename.toLowerCase().endsWith('.png')
                  ? 'image/png'
                  : mFilename.toLowerCase().endsWith('.webp')
                    ? 'image/webp'
                    : mFilename.toLowerCase().endsWith('.gif')
                      ? 'image/gif'
                      : 'image/jpeg',
                sizeBytes: stat.size,
                createdAt:
                  typeof m.updated_at === 'string' && m.updated_at
                    ? m.updated_at
                    : new Date().toISOString(),
              });
              changed = true;
            } else if (db.media[existingIdx].dataUrl) {
              db.media[existingIdx].dataUrl = undefined;
              changed = true;
            }
            continue;
          }

          // File missing on disk — fetch this single sentinel payload and restore it
          const { data: fullRows } = await supa
            .from('blog_posts')
            .select('id,content')
            .eq('id', m.id)
            .eq('website_id', 'manipal')
            .limit(1);
          const rowContent =
            fullRows && fullRows[0] && typeof fullRows[0].content === 'string'
              ? fullRows[0].content
              : '';
          const parsedAsset = rowContent ? extractMediaSentinel(rowContent) : null;
          if (parsedAsset) {
            registerHydratedAsset(parsedAsset);
          }
        }
      }

      // 2. Check optional blog_media table
      try {
        const { data: mediaRows, error: mediaErr } = await supa
          .from('blog_media')
          .select('*')
          .eq('website_id', 'manipal')
          .order('created_at', { ascending: false })
          .limit(300);

        if (!mediaErr && Array.isArray(mediaRows)) {
          for (const rawM of mediaRows) {
            const m = rawM as Record<string, unknown>;
            if (typeof m.id !== 'string' || typeof m.filename !== 'string' || typeof m.url !== 'string') {
              continue;
            }
            registerHydratedAsset({
              id: m.id,
              filename: m.filename,
              url: m.url,
              dataUrl: typeof m.data_url === 'string' ? m.data_url : undefined,
              alt: typeof m.alt === 'string' ? m.alt : '',
              title: typeof m.title === 'string' ? m.title : m.filename,
              mimeType: typeof m.mime_type === 'string' ? m.mime_type : 'image/jpeg',
              sizeBytes: typeof m.size_bytes === 'number' ? m.size_bytes : 0,
              createdAt:
                typeof m.created_at === 'string' && m.created_at
                  ? m.created_at
                  : new Date().toISOString(),
            });
          }
        }
      } catch {
        // blog_media table optional; media sentinel rows handle persistence automatically
      }

      // 3. Backfill any local uploaded media missing from Supabase
      for (const localAsset of db.media) {
        if (
          !deletedMediaSet.has(localAsset.id) &&
          localAsset.url.startsWith('/uploads/media/') &&
          localAsset.dataUrl &&
          !remoteMediaIds.has(localAsset.id)
        ) {
          await syncMediaToSupabaseIfPermitted(localAsset);
        }
      }

      if (changed) {
        writeDb(db);
      }

      // After local media files exist on disk, migrate them permanently to Supabase Storage CDN
      migrateLocalImagesToSupabaseStorageInBackground();
    } catch {
      // Non-blocking background media recovery
    } finally {
      activeMediaHydration = null;
    }
  })();
}

async function hydrateCmsFromSupabase(): Promise<void> {
  if (activeCmsHydration) {
    return activeCmsHydration;
  }
  activeCmsHydration = (async () => {
    const db = readDb();
    const hasServiceRole = Boolean(SUPABASE_SERVICE_ROLE_KEY);
    const supa = getServerSupabaseClient();

    try {
      // 1. FAST query: fetch system state + real blog_posts rows, excluding heavy base64 media sentinels
      let query = supa
        .from('blog_posts')
        .select('*')
        .eq('website_id', 'manipal')
        .not('slug', 'like', `${MEDIA_SENTINEL_SLUG_PREFIX}%`)
        .order('updated_at', { ascending: false })
        .limit(600);
      if (!hasServiceRole) {
        query = query.eq('status', 'published');
      }
      const { data, error } = await query;

      if (error || !Array.isArray(data)) {
        return;
      }

      let changed = false;
      const remoteBlogRows: Array<Record<string, unknown>> = [];
      let remoteState: CloudCmsSystemState | null = null;

      for (const raw of data) {
        const row = raw as Record<string, unknown>;
        const rowId = typeof row.id === 'string' ? row.id : '';
        const rowSlug = typeof row.slug === 'string' ? row.slug : '';

        if (
          rowId === SYSTEM_STATE_POST_ID ||
          rowId.toLowerCase() === SYSTEM_STATE_UUID ||
          rowSlug === SYSTEM_STATE_POST_SLUG
        ) {
          if (typeof row.content === 'string') {
            remoteState = extractCmsSystemState(row.content);
          }
          continue;
        }
        if (
          rowId.startsWith(MEDIA_SENTINEL_ID_PREFIX) ||
          rowSlug.toLowerCase().startsWith(MEDIA_SENTINEL_SLUG_PREFIX)
        ) {
          continue;
        }
        if (rowId && rowSlug && typeof row.title === 'string') {
          remoteBlogRows.push(row);
        }
      }

      // 2. Apply remote system state & deletion tombstones FIRST before processing any blogs/media
      if (remoteState) {
        if (Array.isArray(remoteState.deletedBlogIds)) {
          for (const did of remoteState.deletedBlogIds) {
            if (typeof did === 'string' && addTombstone(db.deletedBlogIds, did)) changed = true;
          }
        }
        if (Array.isArray(remoteState.deletedBlogSlugs)) {
          for (const dslug of remoteState.deletedBlogSlugs) {
            if (typeof dslug === 'string' && addTombstone(db.deletedBlogSlugs, dslug, true)) changed = true;
          }
        }
        if (Array.isArray(remoteState.deletedMediaIds)) {
          for (const dmid of remoteState.deletedMediaIds) {
            if (typeof dmid === 'string' && addTombstone(db.deletedMediaIds, dmid)) changed = true;
          }
        }
        if (remoteState.seedInitialized && !db.seedInitialized) {
          db.seedInitialized = true;
          changed = true;
        }
        const remoteStateMs = remoteState.stateUpdatedAt ? Date.parse(remoteState.stateUpdatedAt) : 0;
        const localSettingsMs = db.settings.updatedAt ? Date.parse(db.settings.updatedAt) : 0;
        if (
          Array.isArray(remoteState.categories) &&
          remoteState.categories.length > 0 &&
          (remoteStateMs >= localSettingsMs || Number.isNaN(localSettingsMs))
        ) {
          db.categories = remoteState.categories;
          changed = true;
        }
        if (
          Array.isArray(remoteState.authors) &&
          remoteState.authors.length > 0 &&
          (remoteStateMs >= localSettingsMs || Number.isNaN(localSettingsMs))
        ) {
          db.authors = remoteState.authors;
          changed = true;
        }
        if (
          remoteState.settings &&
          typeof remoteState.settings === 'object' &&
          (remoteStateMs >= localSettingsMs || Number.isNaN(localSettingsMs))
        ) {
          db.settings = { ...db.settings, ...remoteState.settings };
          changed = true;
        }
      }

      const deletedIdSet = new Set(db.deletedBlogIds);
      const deletedSlugSet = new Set(db.deletedBlogSlugs.map((s) => s.toLowerCase()));
      const deletedMediaSet = new Set(db.deletedMediaIds);

      // Purge any locally cached blogs/media that are in tombstones
      const filteredLocalBlogs = db.blogs.filter(
        (b) => !deletedIdSet.has(b.id) && !deletedSlugSet.has(b.slug.toLowerCase())
      );
      if (filteredLocalBlogs.length !== db.blogs.length) {
        db.blogs = filteredLocalBlogs;
        changed = true;
      }
      const filteredLocalMedia = db.media.filter((m) => !deletedMediaSet.has(m.id));
      if (filteredLocalMedia.length !== db.media.length) {
        db.media = filteredLocalMedia;
        changed = true;
      }

      // 3. Real media sentinel hydration runs lazily in background (non-blocking)

      // 4. Hydrate real blog_posts rows & skip/purge deleted ones
      const remoteIds = new Set<string>();
      const remoteSlugs = new Set<string>();

      for (const row of remoteBlogRows) {
        const rowId = row.id as string;
        const rowSlug = String(row.slug);
        const rowTitle = row.title as string;
        const extracted =
          typeof row.content === 'string'
            ? extractBlogCoreMeta(row.content)
            : { html: '', meta: null };
        const coreMeta = extracted.meta;
        const resolvedId =
          typeof coreMeta?.originalId === 'string' && coreMeta.originalId.trim()
            ? coreMeta.originalId.trim()
            : rowId;

        if (
          deletedIdSet.has(rowId) ||
          deletedIdSet.has(resolvedId) ||
          deletedSlugSet.has(rowSlug.toLowerCase())
        ) {
          await deleteBlogFromSupabaseIfPermitted(resolvedId, rowSlug);
          continue;
        }

        remoteIds.add(rowId);
        remoteIds.add(resolvedId);
        remoteSlugs.add(rowSlug.toLowerCase());

        const remoteUpdated = typeof row.updated_at === 'string' ? Date.parse(row.updated_at) : 0;
        const existingIdx = db.blogs.findIndex(
          (b) =>
            b.id === resolvedId ||
            b.id === rowId ||
            toSupabasePostUuid(b.id) === rowId ||
            b.slug.toLowerCase() === rowSlug.toLowerCase()
        );
        const existingBlog = existingIdx >= 0 ? db.blogs[existingIdx] : undefined;
        const localUpdated = existingBlog ? Date.parse(existingBlog.updatedAt || '') || 0 : -1;

        if (existingIdx === -1 || remoteUpdated > localUpdated) {
          const remoteCatSlug =
            typeof row.category_slug === 'string' && row.category_slug
              ? row.category_slug.trim().toLowerCase()
              : typeof coreMeta?.categorySlug === 'string' && coreMeta.categorySlug
                ? coreMeta.categorySlug.trim().toLowerCase()
                : '';
          const remoteCatName =
            typeof row.category === 'string' && row.category
              ? row.category.trim()
              : typeof row.cta_course === 'string' && row.cta_course
                ? row.cta_course.trim()
                : typeof coreMeta?.categoryName === 'string' && coreMeta.categoryName
                  ? coreMeta.categoryName.trim()
                  : '';

          let matchedCat = db.categories.find(
            (c) =>
              (remoteCatSlug && c.slug === remoteCatSlug) ||
              (remoteCatName && c.name.toLowerCase() === remoteCatName.toLowerCase())
          );
          if (!matchedCat && (remoteCatName || remoteCatSlug)) {
            const catName = remoteCatName || remoteCatSlug;
            const catSlug = remoteCatSlug || slugify(catName) || 'general';
            matchedCat = {
              id: coreMeta?.categoryId || `cat-${catSlug}`,
              name: catName,
              slug: catSlug,
              description: `${catName} guides and university insights.`,
              createdAt: new Date().toISOString(),
            };
            db.categories.push(matchedCat);
            changed = true;
          }
          if (!matchedCat) {
            matchedCat =
              (existingBlog && db.categories.find((c) => c.id === existingBlog.categoryId)) ||
              db.categories[0];
          }

          const remoteAuthorId =
            typeof row.author_id === 'string' && row.author_id
              ? row.author_id.trim()
              : typeof coreMeta?.authorId === 'string' && coreMeta.authorId
                ? coreMeta.authorId.trim()
                : '';
          const remoteAuthorName =
            typeof row.author === 'string' && row.author
              ? row.author.trim()
              : typeof coreMeta?.authorName === 'string' && coreMeta.authorName
                ? coreMeta.authorName.trim()
                : '';

          let matchedAuthor = db.authors.find(
            (a) =>
              (remoteAuthorId && a.id === remoteAuthorId) ||
              (remoteAuthorName && a.name.toLowerCase() === remoteAuthorName.toLowerCase())
          );
          if (!matchedAuthor && remoteAuthorName) {
            matchedAuthor = {
              id: remoteAuthorId || `auth-${slugify(remoteAuthorName) || crypto.randomUUID().slice(0, 6)}`,
              name: remoteAuthorName,
              role: 'Editorial Contributor',
              bio: 'Publishes verified guidance on Online Manipal degrees and careers.',
              avatarUrl: '',
              email: 'editorial@onlinemanipal.edu',
              createdAt: new Date().toISOString(),
            };
            db.authors.push(matchedAuthor);
            changed = true;
          }
          if (!matchedAuthor) {
            matchedAuthor =
              (existingBlog && db.authors.find((a) => a.id === existingBlog.authorId)) ||
              db.authors[0];
          }

          const statusVal =
            row.status === 'published' ||
            row.status === 'draft' ||
            row.status === 'pending_review' ||
            row.status === 'scheduled'
              ? row.status
              : 'published';

          const resolvedFeaturedImage =
            typeof row.featured_image_url === 'string' && row.featured_image_url
              ? row.featured_image_url
              : typeof row.featured_image === 'string' && row.featured_image
                ? row.featured_image
                : typeof coreMeta?.featuredImage === 'string' && coreMeta.featuredImage
                  ? coreMeta.featuredImage
                  : existingBlog?.featuredImage || db.settings.defaultOgImage;

          const rawOgImage =
            typeof row.og_image === 'string' && row.og_image
              ? row.og_image
              : typeof coreMeta?.ogImage === 'string' && coreMeta.ogImage
                ? coreMeta.ogImage
                : existingBlog?.ogImage || '';
          const isStaleStockOg =
            rawOgImage.startsWith('/src/assets/images/') &&
            (resolvedFeaturedImage.startsWith('/uploads/media/') ||
              resolvedFeaturedImage.startsWith('/assets/aistudio/'));
          const resolvedOgImage =
            !rawOgImage || isStaleStockOg ? resolvedFeaturedImage : rawOgImage;

          const mergedPost: BlogPost = {
            id: resolvedId,
            websiteId: 'manipal',
            title: rowTitle,
            slug: rowSlug,
            excerpt: typeof row.excerpt === 'string' ? row.excerpt : existingBlog?.excerpt || '',
            contentHtml:
              typeof row.content === 'string'
                ? sanitizeServerHtml(extracted.html)
                : existingBlog?.contentHtml || '',
            status: statusVal,
            categoryId: matchedCat.id,
            categoryName: remoteCatName || matchedCat.name,
            categorySlug: remoteCatSlug || matchedCat.slug,
            tags: Array.isArray(row.tags)
              ? row.tags.map(String)
              : Array.isArray(coreMeta?.tags)
                ? coreMeta.tags.map(String)
                : existingBlog?.tags || [],
            authorId: matchedAuthor.id,
            authorName: remoteAuthorName || matchedAuthor.name,
            authorRole: matchedAuthor.role,
            authorBio: matchedAuthor.bio,
            featuredImage: resolvedFeaturedImage,
            featuredImageAlt:
              typeof row.featured_image_alt === 'string' && row.featured_image_alt
                ? row.featured_image_alt
                : typeof coreMeta?.featuredImageAlt === 'string' && coreMeta.featuredImageAlt
                  ? coreMeta.featuredImageAlt
                  : existingBlog?.featuredImageAlt || rowTitle,
            featuredImageTitle:
              typeof row.featured_image_title === 'string' && row.featured_image_title
                ? row.featured_image_title
                : typeof coreMeta?.featuredImageTitle === 'string' && coreMeta.featuredImageTitle
                  ? coreMeta.featuredImageTitle
                  : existingBlog?.featuredImageTitle || rowTitle,
            metaTitle:
              typeof row.meta_title === 'string' && row.meta_title ? row.meta_title : rowTitle,
            metaDescription:
              typeof row.meta_description === 'string' && row.meta_description
                ? row.meta_description
                : typeof row.excerpt === 'string'
                  ? row.excerpt
                  : existingBlog?.metaDescription || '',
            focusKeyword:
              typeof row.focus_keyword === 'string'
                ? row.focus_keyword
                : existingBlog?.focusKeyword || '',
            canonicalUrl:
              typeof row.canonical_url === 'string'
                ? row.canonical_url
                : existingBlog?.canonicalUrl || '',
            robots:
              row.robots === 'noindex,nofollow' || coreMeta?.robots === 'noindex,nofollow'
                ? 'noindex,nofollow'
                : 'index,follow',
            ogTitle:
              typeof row.og_title === 'string' && row.og_title
                ? row.og_title
                : typeof coreMeta?.ogTitle === 'string' && coreMeta.ogTitle
                  ? coreMeta.ogTitle
                  : typeof row.meta_title === 'string' && row.meta_title
                    ? row.meta_title
                    : rowTitle,
            ogDescription:
              typeof row.og_description === 'string' && row.og_description
                ? row.og_description
                : typeof coreMeta?.ogDescription === 'string' && coreMeta.ogDescription
                  ? coreMeta.ogDescription
                  : typeof row.meta_description === 'string' && row.meta_description
                    ? row.meta_description
                    : '',
            ogImage: resolvedOgImage,
            faqs: Array.isArray(row.faqs) && row.faqs.length > 0
              ? (row.faqs as BlogPost['faqs'])
              : Array.isArray(coreMeta?.faqs)
                ? coreMeta.faqs
                : existingBlog?.faqs || [],
            ctaEnabled:
              typeof row.cta_enabled === 'boolean'
                ? row.cta_enabled
                : typeof coreMeta?.ctaEnabled === 'boolean'
                  ? coreMeta.ctaEnabled
                  : existingBlog?.ctaEnabled ?? true,
            ctaHeading:
              typeof row.cta_title === 'string' && row.cta_title
                ? row.cta_title
                : typeof row.cta_heading === 'string' && row.cta_heading
                  ? row.cta_heading
                  : typeof coreMeta?.ctaHeading === 'string' && coreMeta.ctaHeading
                    ? coreMeta.ctaHeading
                    : existingBlog?.ctaHeading || db.settings.defaultBlogCtaHeading,
            ctaDescription:
              typeof row.cta_description === 'string' && row.cta_description
                ? row.cta_description
                : typeof coreMeta?.ctaDescription === 'string' && coreMeta.ctaDescription
                  ? coreMeta.ctaDescription
                  : existingBlog?.ctaDescription || db.settings.defaultBlogCtaDescription,
            ctaButtonText:
              typeof row.cta_button_text === 'string' && row.cta_button_text
                ? row.cta_button_text
                : typeof row.cta_text === 'string' && row.cta_text
                  ? row.cta_text
                  : typeof coreMeta?.ctaButtonText === 'string' && coreMeta.ctaButtonText
                    ? coreMeta.ctaButtonText
                    : existingBlog?.ctaButtonText || db.settings.defaultBlogCtaButton,
            inlineFormEnabled:
              typeof row.inline_form_enabled === 'boolean'
                ? row.inline_form_enabled
                : typeof coreMeta?.inlineFormEnabled === 'boolean'
                  ? coreMeta.inlineFormEnabled
                  : existingBlog?.inlineFormEnabled ?? true,
            publishedAt: typeof row.published_at === 'string' ? row.published_at : null,
            scheduledAt:
              typeof row.scheduled_at === 'string'
                ? row.scheduled_at
                : typeof coreMeta?.scheduledAt === 'string'
                  ? coreMeta.scheduledAt
                  : null,
            createdAt:
              typeof row.created_at === 'string' && row.created_at
                ? row.created_at
                : existingBlog?.createdAt || new Date().toISOString(),
            updatedAt:
              typeof row.updated_at === 'string' && row.updated_at
                ? row.updated_at
                : new Date().toISOString(),
          };

          if (existingIdx >= 0) {
            db.blogs[existingIdx] = mergedPost;
          } else {
            db.blogs.unshift(mergedPost);
          }
          changed = true;
        }
      }

      // 5. Anti-resurrection & first-time seed initialization (write actions require service role key)
      if (hasServiceRole) {
        const hasCloudSeedEvidence =
          Boolean(remoteState?.seedInitialized) ||
          (remoteState?.deletedBlogIds?.length ?? 0) > 0 ||
          (remoteState === null && db.deletedBlogIds.length > 0 && db.blogs.length > 0);
        const cloudAlreadyInitialized = remoteIds.size > 0 || hasCloudSeedEvidence;

        if (cloudAlreadyInitialized) {
          // Any default seed blog absent from Supabase was previously deleted — remove locally and never re-upload
          const keptBlogs: BlogPost[] = [];
          for (const localBlog of db.blogs) {
            const isPresentRemotely =
              remoteIds.has(localBlog.id) ||
              remoteIds.has(toSupabasePostUuid(localBlog.id)) ||
              remoteSlugs.has(localBlog.slug.toLowerCase());
            if (!isPresentRemotely && SEED_BLOG_IDS.has(localBlog.id)) {
              addTombstone(db.deletedBlogIds, localBlog.id);
              addTombstone(db.deletedBlogSlugs, localBlog.slug, true);
              changed = true;
              continue;
            }
            keptBlogs.push(localBlog);
          }
          db.blogs = keptBlogs;
          if (!db.seedInitialized) {
            db.seedInitialized = true;
            changed = true;
          }
        } else {
          // Brand-new Supabase project (zero manipal rows and zero remote state):
          // Self-heal if an earlier buggy run wiped seed blogs locally before Supabase was ever synced.
          if (
            db.blogs.length === 0 &&
            db.deletedBlogIds.every((id) => SEED_BLOG_IDS.has(id))
          ) {
            const freshSeed = createInitialSeed();
            db.blogs = freshSeed.blogs;
            db.deletedBlogIds = [];
            db.deletedBlogSlugs = [];
            db.seedInitialized = false;
            changed = true;
          }
          // Sync initial seed blogs once, and only lock seedInitialized if cloud sync actually succeeded.
          let allSynced = db.blogs.length > 0;
          for (const localBlog of db.blogs) {
            const syncRes = await syncBlogToSupabaseIfPermitted(localBlog);
            if (!syncRes.synced) {
              allSynced = false;
            }
          }
          if (allSynced) {
            db.seedInitialized = true;
            const stateSync = await syncCmsSystemStateToSupabase(db);
            if (!stateSync.synced) {
              db.seedInitialized = false;
            }
            changed = true;
          }
        }
      }

      // Deduplicate by lowercase slug (keep most recently updated)
      const seenSlugs = new Set<string>();
      const dedupedBlogs: BlogPost[] = [];
      const sortedForDedup = [...db.blogs].sort(
        (a, b) => Date.parse(b.updatedAt || '') - Date.parse(a.updatedAt || '')
      );
      for (const b of sortedForDedup) {
        const s = b.slug.toLowerCase();
        if (seenSlugs.has(s)) {
          changed = true;
          continue;
        }
        seenSlugs.add(s);
        dedupedBlogs.push(b);
      }
      db.blogs = dedupedBlogs;

      if (changed) {
        writeDb(db);
        if (hasServiceRole && remoteState === null && db.seedInitialized) {
          await syncCmsSystemStateToSupabase(db);
        }
      } else if (hasServiceRole && remoteState === null && db.seedInitialized) {
        await syncCmsSystemStateToSupabase(db);
      }

      if (hasServiceRole) {
        hydrateMediaSentinelsInBackground();
      }
    } catch {
      // Non-blocking startup cloud hydration
    } finally {
      initialCmsHydrationDone = true;
      activeCmsHydration = null;
    }
  })();

  return activeCmsHydration;
}

const CANONICAL_PROD_ORIGIN = 'https://manipaladmission.online';
const GA_MEASUREMENT_ID = (process.env.GA_MEASUREMENT_ID || process.env.VITE_GA_MEASUREMENT_ID || '').trim();
const VALID_GA_MEASUREMENT_ID = /^G-[A-Z0-9]{6,16}$/i.test(GA_MEASUREMENT_ID) ? GA_MEASUREMENT_ID : '';

function getRequestHost(req: Request): string {
  const raw = String(req.headers['x-forwarded-host'] || req.get('host') || `localhost:${PORT}`);
  return raw.split(',')[0].trim().toLowerCase();
}

function getBaseOrigin(req: Request): string {
  const explicitPublicUrl = process.env.PUBLIC_SITE_URL?.trim();
  if (explicitPublicUrl && /^https?:\/\//i.test(explicitPublicUrl)) {
    return explicitPublicUrl.replace(/\/+$/, '');
  }

  const reqHost = getRequestHost(req);
  const reqHostNoPort = reqHost.replace(/:\d+$/, '');
  if (reqHostNoPort === 'manipaladmission.online' || reqHostNoPort === 'www.manipaladmission.online') {
    return CANONICAL_PROD_ORIGIN;
  }
  if (IS_PROD && reqHostNoPort.endsWith('.onrender.com')) {
    return CANONICAL_PROD_ORIGIN;
  }

  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && /^https?:\/\//i.test(envUrl) && !envUrl.toLowerCase().includes('.onrender.com')) {
    return envUrl.replace(/\/+$/, '');
  }

  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http')
    .split(',')[0]
    .trim()
    .toLowerCase();
  return `${proto}://${reqHost}`.replace(/\/+$/, '');
}

function toIsoDuration(durationText: string): string | undefined {
  const lower = durationText.toLowerCase();
  const monthsMatch = lower.match(/(\d+)\s*month/);
  if (monthsMatch) return `P${monthsMatch[1]}M`;
  const yearsMatch = lower.match(/(\d+)\s*year/);
  if (yearsMatch) return `P${yearsMatch[1]}Y`;
  return undefined;
}

function normalizeCanonicalUrl(rawUrl: string | undefined, origin: string, fallbackPath: string): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return `${origin}${fallbackPath}`;
  if (trimmed.toLowerCase().includes('.onrender.com')) {
    try {
      const parsed = new URL(trimmed);
      return `${origin}${parsed.pathname}${parsed.search}`;
    } catch {
      return `${origin}${fallbackPath}`;
    }
  }
  if (trimmed.startsWith('/')) return `${origin}${trimmed}`;
  return trimmed;
}

function xmlEscape(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function htmlAttrEscape(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeIsoDate(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return fallback;
  return parsed.toISOString().split('T')[0];
}

function resolveRouteSeo(req: Request) {
  const origin = getBaseOrigin(req);
  const cleanPath = (req.path || '/').replace(/\/+$/, '') || '/';
  const defaultImg = `${origin}/assets/aistudio/image_b7777927.png`;

  if (cleanPath === '/admin' || cleanPath.startsWith('/admin/')) {
    return {
      statusCode: 200,
      title: 'Online Manipal CMS — Editorial & Leads Admin',
      description: 'Protected Online Manipal CMS administration dashboard.',
      canonical: `${origin}${cleanPath}`,
      robots: 'noindex,nofollow',
      ogType: 'website',
      ogImage: defaultImg,
      jsonLd: [] as Array<Record<string, unknown>>,
    };
  }

  if (cleanPath.startsWith('/courses/') && cleanPath.length > '/courses/'.length) {
    const courseSlug = decodeURIComponent(cleanPath.slice('/courses/'.length)).toLowerCase();
    const course = COURSES.find((c) => c.id.toLowerCase() === courseSlug);
    if (course) {
      const numericFee = Number(course.feeInr.replace(/[^\d]/g, '')) || undefined;
      const ogImg = course.image.startsWith('http') ? course.image : `${origin}${course.image}`;
      const courseUrl = `${origin}/courses/${course.id}`;
      const isoDuration = toIsoDuration(course.duration);
      return {
        statusCode: 200,
        title: `${course.shortTag} — ${course.title} (${course.universityId}) | Online Manipal`,
        description: `${course.overview} Duration: ${course.duration}. Fee: ${course.feeInr}. ${course.accreditation}. Apply online now.`,
        canonical: courseUrl,
        robots: 'index,follow',
        ogType: 'website',
        ogImage: ogImg,
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'Course',
            name: `${course.shortTag} — ${course.title}`,
            description: course.overview,
            url: courseUrl,
            provider: {
              '@type': 'EducationalOrganization',
              name: course.universityName,
              sameAs: `${origin}/`,
            },
            educationalCredentialAwarded: course.title,
            ...(isoDuration ? { timeRequired: isoDuration } : {}),
            hasCourseInstance: {
              '@type': 'CourseInstance',
              courseMode: 'Online',
              courseWorkload: course.duration,
            },
            offers: {
              '@type': 'Offer',
              category: course.category,
              url: courseUrl,
              availability: 'https://schema.org/InStock',
              priceCurrency: 'INR',
              ...(numericFee ? { price: numericFee } : {}),
            },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
              { '@type': 'ListItem', position: 2, name: 'Courses', item: `${origin}/#courses` },
              {
                '@type': 'ListItem',
                position: 3,
                name: `${course.shortTag} (${course.universityId})`,
                item: courseUrl,
              },
            ],
          },
        ],
      };
    }

    return {
      statusCode: 404,
      title: 'Course Not Found — Online Manipal',
      description: 'The requested Online Manipal program could not be found.',
      canonical: `${origin}${cleanPath}`,
      robots: 'noindex,nofollow',
      ogType: 'website',
      ogImage: defaultImg,
      jsonLd: [] as Array<Record<string, unknown>>,
    };
  }

  if (cleanPath === '/blogs') {
    const blogsUrl = `${origin}/blogs/`;
    return {
      statusCode: 200,
      title: 'Online Manipal Blogs — Career Guides, Rankings & Degree Insights',
      description:
        'Explore expert guides on UGC-entitled Online MBA, MCA, MSc, BBA, BCA, BCom degrees, NIRF rankings, AI careers, and admission advice from Online Manipal.',
      canonical: blogsUrl,
      robots: 'index,follow',
      ogType: 'website',
      ogImage: defaultImg,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'Online Manipal Blogs & Career Guides',
          description:
            'Explore expert guides on UGC-entitled Online MBA, MCA, MSc, BBA, BCA, BCom degrees, NIRF rankings, AI careers, and admission advice from Online Manipal.',
          url: blogsUrl,
        },
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
            { '@type': 'ListItem', position: 2, name: 'Blogs', item: blogsUrl },
          ],
        },
      ],
    };
  }

  if (cleanPath.startsWith('/blogs/category/') && cleanPath.length > '/blogs/category/'.length) {
    const catSlug = decodeURIComponent(cleanPath.slice('/blogs/category/'.length)).toLowerCase();
    const db = readDb();
    const cat = db.categories.find((c) => c.slug.toLowerCase() === catSlug);
    if (cat) {
      const catUrl = `${origin}/blogs/category/${cat.slug}/`;
      const catDesc =
        cat.description ||
        'Explore expert guides on UGC-entitled Online MBA, MCA, MSc, BBA, BCA, BCom degrees, rankings, and career updates.';
      return {
        statusCode: 200,
        title: `${cat.name} Blogs — Online Manipal Career & Degree Insights`,
        description: catDesc,
        canonical: catUrl,
        robots: 'index,follow',
        ogType: 'website',
        ogImage: defaultImg,
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: `${cat.name} — Online Manipal Blogs`,
            description: catDesc,
            url: catUrl,
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
              { '@type': 'ListItem', position: 2, name: 'Blogs', item: `${origin}/blogs/` },
              {
                '@type': 'ListItem',
                position: 3,
                name: cat.name,
                item: catUrl,
              },
            ],
          },
        ],
      };
    }

    return {
      statusCode: 404,
      title: 'Category Not Found — Online Manipal',
      description: 'The requested blog category could not be found.',
      canonical: `${origin}${cleanPath}`,
      robots: 'noindex,nofollow',
      ogType: 'website',
      ogImage: defaultImg,
      jsonLd: [] as Array<Record<string, unknown>>,
    };
  }

  if (
    (cleanPath.startsWith('/blogs/') && cleanPath.length > '/blogs/'.length) ||
    (cleanPath.startsWith('/blog/') && cleanPath.length > '/blog/'.length)
  ) {
    const blogSlug = decodeURIComponent(
      cleanPath.startsWith('/blogs/') ? cleanPath.slice('/blogs/'.length) : cleanPath.slice('/blog/'.length)
    ).toLowerCase();
    const db = readDb();
    promoteDueScheduledBlogs(db);
    const post = db.blogs.find((b) => b.slug.toLowerCase() === blogSlug && b.status === 'published');
    if (post) {
      const canonical = normalizeCanonicalUrl(post.canonicalUrl, origin, `/blogs/${post.slug}/`);
      const imgRaw = post.ogImage || post.featuredImage;
      const ogImg = imgRaw
        ? imgRaw.startsWith('http')
          ? imgRaw
          : `${origin}${imgRaw.startsWith('/') ? '' : '/'}${imgRaw}`
        : defaultImg;
      const schemas: Array<Record<string, unknown>> = [
        {
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: post.metaTitle || post.title,
          description: post.metaDescription || post.excerpt,
          image: ogImg,
          datePublished: post.publishedAt || post.createdAt,
          dateModified: post.updatedAt,
          author: { '@type': 'Person', name: post.authorName },
          publisher: {
            '@type': 'Organization',
            name: 'Online Manipal',
            url: `${origin}/`,
            logo: {
              '@type': 'ImageObject',
              url: defaultImg,
            },
          },
          mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': canonical,
          },
        },
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
            { '@type': 'ListItem', position: 2, name: 'Blogs', item: `${origin}/blogs/` },
            {
              '@type': 'ListItem',
              position: 3,
              name: post.categoryName || 'Articles',
              item: `${origin}/blogs/category/${post.categorySlug || 'career-guidance'}/`,
            },
            { '@type': 'ListItem', position: 4, name: post.title, item: canonical },
          ],
        },
      ];

      if (Array.isArray(post.faqs) && post.faqs.length > 0) {
        schemas.push({
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: post.faqs.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: f.answer,
            },
          })),
        });
      }

      return {
        statusCode: 200,
        title: post.metaTitle || post.title,
        description: post.metaDescription || post.excerpt,
        canonical,
        robots: post.robots || 'index,follow',
        ogType: 'article',
        ogImage: ogImg,
        jsonLd: schemas,
      };
    }

    return {
      statusCode: 404,
      title: 'Article Not Found — Online Manipal',
      description: 'The requested article could not be found or is no longer published.',
      canonical: `${origin}${cleanPath}`,
      robots: 'noindex,nofollow',
      ogType: 'website',
      ogImage: defaultImg,
      jsonLd: [] as Array<Record<string, unknown>>,
    };
  }

  if (cleanPath === '/') {
    return {
      statusCode: 200,
      title: 'Online Manipal — UGC-Entitled Online Degrees & Courses',
      description:
        'Explore UGC-entitled online MBA, MCA, MSc, MCom, BBA, BCA, BA, BCom degrees and executive certifications from Manipal universities (MAHE, MUJ, SMU).',
      canonical: `${origin}/`,
      robots: 'index,follow',
      ogType: 'website',
      ogImage: defaultImg,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'EducationalOrganization',
          name: 'Online Manipal',
          url: `${origin}/`,
          logo: defaultImg,
          description:
            'UGC-entitled online MBA, MCA, MSc, MCom, BBA, BCA, BA, BCom degrees and certifications from MAHE, Manipal University Jaipur (MUJ), and Sikkim Manipal University (SMU).',
          contactPoint: {
            '@type': 'ContactPoint',
            telephone: '+91-6388603391',
            contactType: 'admissions',
            areaServed: 'IN',
            availableLanguage: ['English', 'Hindi'],
          },
        },
        {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'Online Manipal',
          url: `${origin}/`,
          potentialAction: {
            '@type': 'SearchAction',
            target: `${origin}/blogs/?search={search_term_string}`,
            'query-input': 'required name=search_term_string',
          },
        },
        {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: FAQS.slice(0, 6).map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: f.answer,
            },
          })),
        },
      ],
    };
  }

  return {
    statusCode: 404,
    title: 'Page Not Found — Online Manipal',
    description: 'The requested Online Manipal page could not be found.',
    canonical: `${origin}${cleanPath}`,
    robots: 'noindex,nofollow',
    ogType: 'website',
    ogImage: defaultImg,
    jsonLd: [] as Array<Record<string, unknown>>,
  };
}

function injectRouteSeoHtml(html: string, req: Request): { html: string; statusCode: number } {
  const seo = resolveRouteSeo(req);
  const escTitle = htmlAttrEscape(seo.title);
  const escDesc = htmlAttrEscape(seo.description);
  const escCanon = htmlAttrEscape(seo.canonical);
  const escRobots = htmlAttrEscape(seo.robots);
  const escOgType = htmlAttrEscape(seo.ogType);
  const escOgImg = htmlAttrEscape(seo.ogImage);

  let out = html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escTitle}</title>`)
    .replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i, `<meta name="description" content="${escDesc}" />`)
    .replace(/<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i, `<meta name="robots" content="${escRobots}" />`)
    .replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i, `<link rel="canonical" href="${escCanon}" />`)
    .replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${escTitle}" />`)
    .replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:description" content="${escDesc}" />`)
    .replace(/<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:type" content="${escOgType}" />`)
    .replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:url" content="${escCanon}" />`)
    .replace(/<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:image" content="${escOgImg}" />`)
    .replace(/<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:title" content="${escTitle}" />`)
    .replace(/<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:description" content="${escDesc}" />`)
    .replace(/<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:image" content="${escOgImg}" />`);

  if (seo.jsonLd.length > 0) {
    const jsonLdScripts = seo.jsonLd
      .map(
        (obj) =>
          `<script type="application/ld+json" data-cms-jsonld="true">${JSON.stringify(obj).replace(
            /<\/script/gi,
            '<\\/script'
          )}</script>`
      )
      .join('\n    ');
    out = out.replace(
      /<script\s+type="application\/ld\+json"\s+data-cms-jsonld="true">[\s\S]*?<\/script>/i,
      jsonLdScripts
    );
  } else {
    out = out.replace(
      /<script\s+type="application\/ld\+json"\s+data-cms-jsonld="true">[\s\S]*?<\/script>/i,
      ''
    );
  }

  if (VALID_GA_MEASUREMENT_ID && !out.includes('googletagmanager.com/gtag/js')) {
    const gaId = htmlAttrEscape(VALID_GA_MEASUREMENT_ID);
    const gaSnippet = `<script async src="https://www.googletagmanager.com/gtag/js?id=${gaId}"></script>
    <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}',{anonymize_ip:true});</script>`;
    out = out.replace('</head>', `    ${gaSnippet}\n  </head>`);
  }

  return { html: out, statusCode: seo.statusCode };
}

// Compression handled via standard `compression` middleware (handles backpressure & drain cleanly)

const blogUpsertSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(300),
  slug: z.string().trim().min(2).max(220),
  excerpt: z.string().trim().max(1000).default(''),
  contentHtml: z.string().min(1, 'Article content is required').max(500_000),
  status: z.enum(['draft', 'pending_review', 'published', 'scheduled']).default('draft'),
  categoryId: z.string().trim().default(''),
  tags: z.array(z.string().trim().max(100)).max(25).default([]),
  authorId: z.string().trim().default(''),
  featuredImage: z
    .string()
    .trim()
    .max(600)
    .default('')
    .refine(isSafeUrlOrPath, 'Featured image must use https://, http://, or a safe /path'),
  featuredImageAlt: z.string().trim().max(500).default(''),
  featuredImageTitle: z.string().trim().max(300).default(''),
  metaTitle: z.string().trim().max(220).default(''),
  metaDescription: z.string().trim().max(500).default(''),
  focusKeyword: z.string().trim().max(500).default(''),
  canonicalUrl: z
    .string()
    .trim()
    .max(600)
    .default('')
    .refine(isSafeUrlOrPath, 'Canonical URL must use https://, http://, or a safe /path'),
  robots: z.enum(['index,follow', 'noindex,nofollow']).default('index,follow'),
  ogTitle: z.string().trim().max(220).default(''),
  ogDescription: z.string().trim().max(500).default(''),
  ogImage: z
    .string()
    .trim()
    .max(600)
    .default('')
    .refine(isSafeUrlOrPath, 'OG image must use https://, http://, or a safe /path'),
  faqs: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        question: z.string().trim().min(2).max(400),
        answer: z.string().trim().min(2).max(3000),
      })
    )
    .max(30)
    .default([]),
  ctaEnabled: z.boolean().default(true),
  ctaHeading: z.string().trim().max(300).default(''),
  ctaDescription: z.string().trim().max(600).default(''),
  ctaButtonText: z.string().trim().max(80).default('Apply Now'),
  inlineFormEnabled: z.boolean().default(true),
  scheduledAt: z.string().nullable().optional(),
});

const BLOG_FIELD_LABELS: Record<string, string> = {
  title: 'Blog Title (H1)',
  slug: 'URL Slug',
  excerpt: 'Short Description / Excerpt',
  contentHtml: 'Blog Content',
  categoryId: 'Category',
  tags: 'Tags',
  authorId: 'Author',
  featuredImage: 'Feature Image URL',
  featuredImageAlt: 'Image Alt Text',
  featuredImageTitle: 'Image Title',
  metaTitle: 'Meta Title',
  metaDescription: 'Meta Description',
  focusKeyword: 'Focus Keyword',
  canonicalUrl: 'Canonical URL',
  ogTitle: 'OG Title',
  ogDescription: 'OG Description',
  ogImage: 'OG Image URL',
  faqs: 'FAQs',
  ctaHeading: 'CTA Heading',
  ctaDescription: 'CTA Description',
  ctaButtonText: 'CTA Button Text',
};

function formatBlogZodError(err: z.ZodError): string {
  const issue = err.issues[0];
  if (!issue) return 'Invalid blog data';
  const rawField = String(issue.path[0] ?? '');
  const label = BLOG_FIELD_LABELS[rawField] || rawField;
  if (label && !issue.message.toLowerCase().includes(label.toLowerCase())) {
    return `${label}: ${issue.message}`;
  }
  return issue.message;
}

async function startServer() {
  // Fast synchronous local owner & store initialization so server binds immediately
  ensureLockedOwnerAdmin(readDb());

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(compression({ threshold: 1024 }));
  app.use(express.json({ limit: '8mb' }));

  // Production HTTPS + www -> apex redirect behind reverse proxy (excludes localhost & health probe)
  app.use((req, res, next) => {
    if (req.path !== '/api/health' && req.path !== '/api/health/db') {
      const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
      const host = getRequestHost(req);
      const hostNoPort = host.replace(/:\d+$/, '');
      const isLocal = hostNoPort === 'localhost' || hostNoPort === '127.0.0.1';
      if (!isLocal && IS_PROD && hostNoPort === 'www.manipaladmission.online') {
        res.redirect(301, `${CANONICAL_PROD_ORIGIN}${req.originalUrl}`);
        return;
      }
      if (!isLocal && IS_PROD && forwardedProto === 'http' && host) {
        res.redirect(301, `https://${host}${req.originalUrl}`);
        return;
      }
    }
    next();
  });

  // 301 Redirect legacy /blog/:slug -> /blogs/:slug/ to eliminate duplicate URLs
  app.get('/blog/:slug', (req, res) => {
    const slug = encodeURIComponent(String(req.params.slug || '').trim().toLowerCase());
    if (!slug) {
      res.redirect(301, '/blogs/');
      return;
    }
    res.redirect(301, `/blogs/${slug}/`);
  });

  // Security & Caching headers (keeps iframe compatibility intact; omits X-Frame-Options)
  app.use((req, res, next) => {
    const isHttps =
      req.secure ||
      String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase() === 'https';
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), interest-cohort=()');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    if (IS_PROD) {
      if (isHttps) {
        res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
      }
      const gaScriptSrc = VALID_GA_MEASUREMENT_ID
        ? " 'unsafe-inline' https://www.googletagmanager.com"
        : '';
      const gaConnectSrc = VALID_GA_MEASUREMENT_ID
        ? ' https://www.google-analytics.com https://*.google-analytics.com https://www.googletagmanager.com'
        : '';
      res.setHeader(
        'Content-Security-Policy',
        `default-src 'self'; script-src 'self'${gaScriptSrc}; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https: http:; connect-src 'self' https://*.supabase.co wss://*.supabase.co https://manipaladmission.online${gaConnectSrc}; object-src 'none'; base-uri 'self'; form-action 'self'`
      );
    }

    if (req.path.startsWith('/api') || req.path.startsWith('/admin')) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    } else if (
      req.path.startsWith('/assets/') ||
      req.path.startsWith('/src/assets/') ||
      req.path === '/favicon.png' ||
      req.path === '/favicon.ico' ||
      req.path === '/apple-touch-icon.png'
    ) {
      res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
    }
    next();
  });

  app.use('/uploads/media', express.static(UPLOAD_ROOT, { maxAge: '7d' }));
  app.get('/uploads/media/:filename', asyncHandler(async (req, res, next) => {
    const requestedName = String(req.params.filename || '').trim();
    if (!/^[a-z0-9._-]+$/i.test(requestedName)) {
      next();
      return;
    }
    const db = readDb();
    let asset = db.media.find((m) => m.filename === requestedName);

    // On-demand recovery from Supabase (blog_media or blog_posts sentinel) if disk/local memory wiped
    if (!asset?.dataUrl && SUPABASE_SERVICE_ROLE_KEY) {
      try {
        const supa = getServerSupabaseClient();
        const { data, error } = await supa
          .from('blog_media')
          .select('*')
          .eq('website_id', 'manipal')
          .eq('filename', requestedName)
          .limit(1);
        if (!error && data && data[0]) {
          const m = data[0] as Record<string, unknown>;
          const mediaId = typeof m.id === 'string' ? m.id : `media-${crypto.randomUUID().slice(0, 8)}`;
          if (!db.deletedMediaIds.includes(mediaId) && typeof m.data_url === 'string' && m.data_url) {
            restoreMediaFileToDiskIfSafe(requestedName, m.data_url);
            asset = {
              id: mediaId,
              filename: requestedName,
              url: `/uploads/media/${requestedName}`,
              dataUrl: m.data_url,
              alt: typeof m.alt === 'string' ? m.alt : '',
              title: typeof m.title === 'string' ? m.title : requestedName,
              mimeType: typeof m.mime_type === 'string' ? m.mime_type : 'image/jpeg',
              sizeBytes: typeof m.size_bytes === 'number' ? m.size_bytes : 0,
              createdAt:
                typeof m.created_at === 'string' ? m.created_at : new Date().toISOString(),
            };
            if (!db.media.some((item) => item.filename === requestedName)) {
              db.media.unshift(asset);
              writeDb(db);
            }
          }
        }

        if (!asset?.dataUrl) {
          const { data: postMediaRows } = await supa
            .from('blog_posts')
            .select('id,content')
            .eq('website_id', 'manipal')
            .eq('title', requestedName)
            .like('slug', `${MEDIA_SENTINEL_SLUG_PREFIX}%`)
            .limit(1);
          const rowContent =
            postMediaRows && postMediaRows[0] && typeof postMediaRows[0].content === 'string'
              ? postMediaRows[0].content
              : '';
          const parsedAsset = rowContent ? extractMediaSentinel(rowContent) : null;
          if (parsedAsset && !db.deletedMediaIds.includes(parsedAsset.id) && parsedAsset.dataUrl) {
            restoreMediaFileToDiskIfSafe(requestedName, parsedAsset.dataUrl);
            asset = parsedAsset;
            if (!db.media.some((item) => item.filename === requestedName)) {
              db.media.unshift({ ...parsedAsset, dataUrl: undefined });
              writeDb(db);
            }
          }
        }
      } catch {
        // Fall through
      }
    }

    if (!asset?.dataUrl) {
      res.status(404).type('text/plain').send('Image not found');
      return;
    }
    const match = asset.dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      res.status(404).type('text/plain').send('Image not found');
      return;
    }
    const buf = Buffer.from(match[2], 'base64');
    res.setHeader('Content-Type', match[1] === 'image/jpg' ? 'image/jpeg' : match[1]);
    res.setHeader('Cache-Control', 'public, max-age=604800');
    res.send(buf);
  }));

  // Instant Health Probe (non-blocking for Render startup checks)
  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      status: 'healthy',
      service: 'online-manipal-cms',
      uptimeSec: Math.round((Date.now() - SERVER_STARTED_AT) / 1000),
      timestamp: new Date().toISOString(),
    });
  });

  // Database Health Probe (used by daily 8:00 AM IST monitoring & diagnostics; never leaks secrets)
  app.get('/api/health/db', asyncHandler(async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const started = Date.now();
    try {
      const supa = getServerSupabaseClient();
      const probe = Promise.all([
        supa.from(SUPABASE_TABLE_NAME).select('id').limit(1),
        supa.from('blog_posts').select('id').limit(1),
      ]);
      const timeout = new Promise<never>((_resolve, reject) =>
        setTimeout(() => reject(new Error('DB health probe timed out')), 4000)
      );
      const [leadsRes, blogsRes] = await Promise.race([probe, timeout]);
      const latencyMs = Date.now() - started;
      const reachable = !leadsRes.error && !blogsRes.error;
      res.status(reachable ? 200 : 503).json({
        ok: reachable,
        db: {
          configured: Boolean(SUPABASE_SERVICE_ROLE_KEY),
          reachable,
          latencyMs,
        },
      });
    } catch {
      res.status(503).json({
        ok: false,
        db: {
          configured: Boolean(SUPABASE_SERVICE_ROLE_KEY),
          reachable: false,
          latencyMs: Date.now() - started,
        },
      });
    }
  }));

  // Public Supabase Leads Proxy (uses SUPABASE_SERVICE_ROLE_KEY if configured, else publishable key)
  app.post('/api/leads', asyncHandler(async (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkLeadRateLimit(ip)) {
      res.status(429).json({ error: 'Too many enquiries submitted. Please wait a few minutes and try again.' });
      return;
    }
    const schema = z.object({
      ref_id: z.string().trim().max(40).optional(),
      name: z.string().trim().min(2, 'Full name is required').max(140),
      email: z.string().trim().email('Valid email is required').max(180),
      phone: z.string().trim().min(7, 'Valid phone number is required').max(40),
      course: z.string().trim().min(2, 'Course selection is required').max(260),
      university_name: z.string().trim().max(120).optional(),
      university_slug: z.string().trim().max(120).optional(),
      source_type: z.enum(['website', 'blog', 'landing_page', 'admission_page']).optional(),
      source_page: z.string().trim().max(300).optional(),
      source_url: z.string().trim().max(600).optional(),
      source_blog_title: z.string().trim().max(240).nullable().optional(),
      source_blog_slug: z.string().trim().max(160).nullable().optional(),
      form_name: z.string().trim().max(120).optional(),
      company_website: z.string().trim().max(200).optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid enquiry data.' });
      return;
    }

    const d = parsed.data;
    // Silent honeypot drop for automated spam bots
    if (d.company_website && d.company_website.length > 0) {
      const botRef = d.ref_id || `OMU-${Date.now().toString().slice(-6)}`;
      res.status(201).json({ ok: true, refId: botRef, usedFallbackColumns: false });
      return;
    }
    const phoneDigits = d.phone.replace(/\D/g, '');
    if (phoneDigits.length < 10) {
      res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
      return;
    }

    const supa = getServerSupabaseClient();
    const refId = d.ref_id || `OMU-${Date.now().toString().slice(-6)}`;
    const universityName = sanitizePlainText(d.university_name || 'Online Manipal', 120);
    const sourceType = d.source_type || 'website';
    const sourcePage = sanitizePlainText(d.source_page || '/', 300);
    const formName = sanitizePlainText(d.form_name || 'admission_enquiry_form', 120);
    const blogTitle = d.source_blog_title ? sanitizePlainText(d.source_blog_title, 240) : null;
    const contextMessage = [
      `University: ${universityName}`,
      `Source: ${sourceType}`,
      `Page: ${sourcePage}`,
      `Form: ${formName}`,
      blogTitle ? `Blog: ${blogTitle}` : null,
      `Ref: ${refId}`,
    ]
      .filter(Boolean)
      .join(' | ');

    const fullRow = {
      ref_id: refId,
      name: sanitizePlainText(d.name, 140),
      email: d.email.toLowerCase(),
      phone: sanitizePlainText(d.phone, 40),
      course: sanitizePlainText(d.course, 260),
      website_source: 'manipal',
      message: contextMessage,
      university_name: universityName,
      university_slug: sanitizePlainText(d.university_slug || 'online-manipal', 120),
      source_type: sourceType,
      source_page: sourcePage,
      source_url: sanitizePlainText(d.source_url || '', 600),
      source_blog_title: blogTitle,
      source_blog_slug: d.source_blog_slug ? sanitizePlainText(d.source_blog_slug, 160) : null,
      form_name: formName,
      status: 'new',
    };

    const { error: fullErr } = await supa.from(SUPABASE_TABLE_NAME).insert([fullRow]);
    if (!fullErr) {
      res.status(201).json({ ok: true, refId, usedFallbackColumns: false });
      return;
    }

    const isMissingColumn = (err: { code?: string; message?: string } | null) => {
      if (!err) return false;
      const m = (err.message || '').toLowerCase();
      return (
        err.code === 'PGRST204' ||
        err.code === '42703' ||
        m.includes('could not find') ||
        m.includes('column')
      );
    };

    if (isMissingColumn(fullErr)) {
      const { error: legacyErr } = await supa.from(SUPABASE_TABLE_NAME).insert([
        {
          name: fullRow.name,
          email: fullRow.email,
          phone: fullRow.phone,
          course: fullRow.course,
          website_source: 'manipal',
          message: contextMessage,
        },
      ]);

      if (!legacyErr) {
        res.status(201).json({ ok: true, refId, usedFallbackColumns: true });
        return;
      }

      if (isMissingColumn(legacyErr)) {
        const contextCourse = [
          fullRow.course,
          `[${universityName}]`,
          `src:${sourceType}`,
          fullRow.source_blog_slug ? `blog:${fullRow.source_blog_slug}` : null,
          `ref:${refId}`,
        ]
          .filter(Boolean)
          .join(' | ');

        const { error: coreErr } = await supa.from(SUPABASE_TABLE_NAME).insert([
          {
            name: fullRow.name,
            email: fullRow.email,
            phone: fullRow.phone,
            course: contextCourse,
          },
        ]);

        if (!coreErr) {
          res.status(201).json({ ok: true, refId, usedFallbackColumns: true });
          return;
        }
      }

      res.status(502).json({
        ok: false,
        error: legacyErr.message || 'Unable to save enquiry to Supabase.',
        code: legacyErr.code,
      });
      return;
    }

    res.status(502).json({
      ok: false,
      error: fullErr.message || 'Unable to save enquiry to Supabase.',
      code: fullErr.code,
    });
  }));

  // --------------------------------------------------------------------------
  // AUTH ROUTES (LOCKED TO SINGLE OWNER)
  // --------------------------------------------------------------------------
  app.get('/api/auth/status', asyncHandler(async (_req, res) => {
    const db = readDb();
    await hydrateSingleAdminFromSupabase(db);
    res.json({
      hasAdmin: true,
      ownerLocked: true,
      universityName: db.settings.universityName,
    });
  }));

  app.post('/api/auth/setup', (_req, res) => {
    res.status(403).json({
      error: 'Public admin registration is permanently disabled. Only the authorized owner account can sign in.',
    });
  });

  app.post('/api/auth/login', asyncHandler(async (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkLoginRateLimit(ip)) {
      res.status(429).json({ error: 'Too many login attempts. Please wait 15 minutes.' });
      return;
    }

    const schema = z.object({
      email: z.string().trim().email(),
      password: z.string().min(1),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a valid email and password.' });
      return;
    }

    const normalizedEmail = parsed.data.email.trim().toLowerCase();
    if (normalizedEmail !== LOCKED_OWNER_EMAIL) {
      res.status(401).json({ error: 'Unauthorized email. Only the registered owner account can access this portal.' });
      return;
    }

    const db = readDb();
    await hydrateSingleAdminFromSupabase(db);
    const user = db.admins.find((a) => a.email.trim().toLowerCase() === LOCKED_OWNER_EMAIL);
    if (!user || !verifyPassword(parsed.data.password, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = createSessionForAdmin(user.id);
    setSessionCookie(res, token, req);

    res.json({
      token,
      user: toPublicAdmin(user),
    });
  }));

  app.post('/api/auth/logout', requireCsrfOnCookieMutations, (req, res) => {
    const resolved = resolveSessionAdmin(req);
    if (resolved) {
      const db = readDb();
      db.sessions = db.sessions.filter((s) => s.tokenHash !== resolved.tokenHash);
      writeDb(db);
    }
    clearSessionCookie(res, req);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req, res) => {
    const resolved = resolveSessionAdmin(req);
    if (!resolved) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }
    res.json({ user: toPublicAdmin(resolved.user) });
  });

  app.post('/api/auth/reset-password', async (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkLoginRateLimit(ip)) {
      res.status(429).json({ error: 'Too many reset attempts. Please try again later.' });
      return;
    }

    const schema = z.object({
      email: z.string().trim().email(),
      recoveryCode: z.string().trim().min(6),
      newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid reset request' });
      return;
    }

    if (parsed.data.email.trim().toLowerCase() !== LOCKED_OWNER_EMAIL) {
      res.status(401).json({ error: 'Unauthorized email. Only the registered owner account can reset its password.' });
      return;
    }

    const db = readDb();
    await hydrateSingleAdminFromSupabase(db);
    const user = db.admins.find((a) => a.email.trim().toLowerCase() === LOCKED_OWNER_EMAIL);
    const providedHash = sha256(parsed.data.recoveryCode.toUpperCase());
    if (
      !user ||
      !crypto.timingSafeEqual(Buffer.from(providedHash, 'hex'), Buffer.from(user.recoveryHash, 'hex'))
    ) {
      res.status(401).json({ error: 'Invalid email or backup recovery code.' });
      return;
    }

    const { hash, salt } = hashPassword(parsed.data.newPassword);
    const nextRecovery = `OM-${crypto.randomBytes(4).toString('hex').toUpperCase()}-${crypto
      .randomBytes(3)
      .toString('hex')
      .toUpperCase()}`;
    user.passwordHash = hash;
    user.passwordSalt = salt;
    user.recoveryHash = sha256(nextRecovery);
    db.sessions = db.sessions.filter((s) => s.adminId !== user.id);
    writeDb(db);
    await syncSingleAdminToSupabase(user);

    res.json({ ok: true, newRecoveryCode: nextRecovery });
  });

  app.post('/api/auth/change-password', requireCsrfOnCookieMutations, requireAdmin, async (req: AuthedRequest, res) => {
    const schema = z.object({
      currentPassword: z.string().min(1),
      newPassword: z.string().min(8).max(128),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password payload' });
      return;
    }

    const db = readDb();
    const user = db.admins.find((a) => a.id === req.adminUser!.id);
    if (!user || !verifyPassword(parsed.data.currentPassword, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    const { hash, salt } = hashPassword(parsed.data.newPassword);
    user.passwordHash = hash;
    user.passwordSalt = salt;
    user.createdAt = new Date().toISOString();
    writeDb(db);
    await syncSingleAdminToSupabase(user);
    res.json({ ok: true });
  });

  // --------------------------------------------------------------------------
  // PUBLIC BLOG & SEO ROUTES
  // --------------------------------------------------------------------------
  app.get('/api/public/settings', asyncHandler(async (_req, res) => {
    await awaitInitialHydration(3000);
    const db = readDb();
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json({ settings: db.settings });
  }));

  app.get('/api/public/categories', asyncHandler(async (_req, res) => {
    await awaitInitialHydration(3000);
    const db = readDb();
    promoteDueScheduledBlogs(db);
    const counts = new Map<string, number>();
    for (const b of db.blogs) {
      if (b.status === 'published' && !isInternalSystemPostRow(b.id, b.slug)) {
        counts.set(b.categoryId, (counts.get(b.categoryId) ?? 0) + 1);
      }
    }
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json({
      categories: db.categories.map((c) => ({
        ...c,
        publishedCount: counts.get(c.id) ?? 0,
      })),
    });
  }));

  app.get('/api/public/blogs', asyncHandler(async (req, res) => {
    await awaitInitialHydration(3000);
    const db = readDb();
    promoteDueScheduledBlogs(db);

    const categorySlug = typeof req.query.category === 'string' ? req.query.category.trim().toLowerCase() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));

    let list = db.blogs
      .filter((b) => b.status === 'published' && !isInternalSystemPostRow(b.id, b.slug))
      .sort((a, b) => {
        const da = new Date(a.publishedAt || a.createdAt).getTime();
        const dbTime = new Date(b.publishedAt || b.createdAt).getTime();
        return dbTime - da;
      });

    if (categorySlug && categorySlug !== 'all') {
      list = list.filter((b) => b.categorySlug.toLowerCase() === categorySlug);
    }

    if (search) {
      list = list.filter(
        (b) =>
          b.title.toLowerCase().includes(search) ||
          b.excerpt.toLowerCase().includes(search) ||
          b.categoryName.toLowerCase().includes(search) ||
          b.tags.some((t) => t.toLowerCase().includes(search))
      );
    }

    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const offset = (page - 1) * limit;
    const items = list.slice(offset, offset + limit);

    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json({
      blogs: items,
      pagination: { page, limit, total, totalPages },
    });
  }));

  app.get('/api/public/blogs/:slug', asyncHandler(async (req, res) => {
    await awaitInitialHydration(3000);
    const db = readDb();
    promoteDueScheduledBlogs(db);
    const slug = req.params.slug.trim().toLowerCase();
    const post = db.blogs.find(
      (b) =>
        !isInternalSystemPostRow(b.id, b.slug) &&
        b.slug.toLowerCase() === slug &&
        b.status === 'published'
    );
    if (!post) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.status(404).json({ error: 'Article not found.' });
      return;
    }

    const related = db.blogs
      .filter(
        (b) =>
          b.status === 'published' &&
          b.id !== post.id &&
          !isInternalSystemPostRow(b.id, b.slug)
      )
      .sort((a, b) => {
        const aSame = a.categoryId === post.categoryId ? 1 : 0;
        const bSame = b.categoryId === post.categoryId ? 1 : 0;
        return bSame - aSame;
      })
      .slice(0, 3);

    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json({ blog: post, related });
  }));

  app.get('/sitemap.xml', asyncHandler(async (req, res) => {
    await awaitInitialHydration(3000);
    const db = readDb();
    promoteDueScheduledBlogs(db);
    const origin = getBaseOrigin(req);
    const published = db.blogs.filter(
      (b) =>
        b.status === 'published' &&
        b.robots !== 'noindex,nofollow' &&
        !isInternalSystemPostRow(b.id, b.slug)
    );

    const todayIso = new Date().toISOString().split('T')[0];
    const urls: Array<{ loc: string; lastmod: string; priority: string; changefreq: string }> = [
      {
        loc: `${origin}/`,
        lastmod: todayIso,
        priority: '1.0',
        changefreq: 'weekly',
      },
      {
        loc: `${origin}/blogs/`,
        lastmod: todayIso,
        priority: '0.9',
        changefreq: 'daily',
      },
    ];

    const usedCategories = new Set(published.map((b) => b.categorySlug));
    for (const cat of db.categories) {
      if (usedCategories.has(cat.slug)) {
        urls.push({
          loc: `${origin}/blogs/category/${cat.slug}/`,
          lastmod: todayIso,
          priority: '0.7',
          changefreq: 'weekly',
        });
      }
    }

    for (const course of COURSES) {
      urls.push({
        loc: `${origin}/courses/${course.id}`,
        lastmod: todayIso,
        priority: '0.85',
        changefreq: 'weekly',
      });
    }

    for (const blog of published) {
      const lm = safeIsoDate(blog.updatedAt || blog.publishedAt || blog.createdAt, todayIso);
      urls.push({
        loc: `${origin}/blogs/${blog.slug}/`,
        lastmod: lm,
        priority: '0.8',
        changefreq: 'weekly',
      });
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map(
        (u) =>
          `  <url>\n    <loc>${xmlEscape(u.loc)}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
      )
      .join('\n')}\n</urlset>`;

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, must-revalidate');
    res.send(xml);
  }));

  app.get('/robots.txt', (req, res) => {
    const origin = getBaseOrigin(req);
    const txt = [
      'User-agent: *',
      'Allow: /',
      'Allow: /courses/',
      'Allow: /blogs/',
      'Allow: /llms.txt',
      'Allow: /llms-full.txt',
      'Disallow: /admin/',
      'Disallow: /api/',
      '',
      `Sitemap: ${origin}/sitemap.xml`,
    ].join('\n');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
    res.send(txt);
  });

  app.get('/llms.txt', asyncHandler(async (req, res) => {
    await awaitInitialHydration(3000);
    const db = readDb();
    promoteDueScheduledBlogs(db);
    const origin = getBaseOrigin(req);
    const published = db.blogs.filter(
      (b) =>
        b.status === 'published' &&
        b.robots !== 'noindex,nofollow' &&
        !isInternalSystemPostRow(b.id, b.slug)
    );

    const lines: string[] = [
      '# Online Manipal Admissions Portal',
      '',
      '> Official admissions guidance and program directory for UGC-entitled online degrees and executive certifications offered by Manipal Academy of Higher Education (MAHE), Manipal University Jaipur (MUJ), and Sikkim Manipal University (SMU).',
      '',
      '## Key Pages',
      `- [Home](${origin}/): Overview of Online Manipal degrees, accreditations, rankings, placements, and admission enquiry.`,
      `- [Blogs & Career Guides](${origin}/blogs/): Expert articles on UGC-DEB validity, NIRF rankings, AI careers, and online degree comparisons.`,
      `- [Sitemap](${origin}/sitemap.xml): Full XML sitemap of public pages.`,
      `- [Full Context](${origin}/llms-full.txt): Detailed catalog of online courses and published guides.`,
      '',
      '## Partner Universities',
      ...UNIVERSITIES.map((u) => `- **${u.name} (${u.id})** — ${u.location}: ${u.credential}. ${u.rankNote}.`),
      '',
      '## Online Courses',
      ...COURSES.map(
        (c) =>
          `- [${c.shortTag} — ${c.title} (${c.universityId})](${origin}/courses/${c.id}): ${c.duration}, ${c.feeInr}. ${c.accreditation}.`
      ),
      '',
      '## Published Guides & Articles',
      ...published.map(
        (b) => `- [${b.title}](${origin}/blogs/${b.slug}/): ${(b.metaDescription || b.excerpt || '').replace(/\s+/g, ' ').trim()}`
      ),
      '',
      '## Contact & Admissions',
      '- Admissions Phone / WhatsApp: +91 63886 03391',
      `- Website: ${origin}/`,
    ];

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
    res.send(lines.join('\n') + '\n');
  }));

  app.get('/llms-full.txt', asyncHandler(async (req, res) => {
    await awaitInitialHydration(3000);
    const db = readDb();
    promoteDueScheduledBlogs(db);
    const origin = getBaseOrigin(req);
    const published = db.blogs.filter(
      (b) =>
        b.status === 'published' &&
        b.robots !== 'noindex,nofollow' &&
        !isInternalSystemPostRow(b.id, b.slug)
    );

    const lines: string[] = [
      '# Online Manipal Admissions Portal — Full Reference',
      '',
      'UGC-entitled online degrees and executive certifications from MAHE, Manipal University Jaipur (MUJ), and Sikkim Manipal University (SMU).',
      '',
      '## Frequently Asked Questions',
      ...FAQS.flatMap((f) => [`### ${f.question}`, f.answer, '']),
      '## Complete Course Directory',
      ...COURSES.flatMap((c) => [
        `### ${c.shortTag} — ${c.title} (${c.universityId})`,
        `- URL: ${origin}/courses/${c.id}`,
        `- University: ${c.universityName}`,
        `- Category: ${c.category}`,
        `- Duration: ${c.duration}`,
        `- Fee: ${c.feeInr} (${c.emiFrom})`,
        `- Accreditation: ${c.accreditation}`,
        `- Eligibility: ${c.eligibility}`,
        `- Overview: ${c.overview}`,
        '',
      ]),
      '## Published Articles',
      ...published.flatMap((b) => [
        `### ${b.title}`,
        `- URL: ${origin}/blogs/${b.slug}/`,
        `- Category: ${b.categoryName}`,
        `- Summary: ${(b.metaDescription || b.excerpt || '').replace(/\s+/g, ' ').trim()}`,
        '',
      ]),
    ];

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
    res.send(lines.join('\n') + '\n');
  }));

  // --------------------------------------------------------------------------
  // PROTECTED ADMIN CMS ROUTES (/api/admin/*)
  // --------------------------------------------------------------------------
  app.use('/api/admin', requireCsrfOnCookieMutations, requireAdmin);

  app.get('/api/admin/stats', asyncHandler(async (_req, res) => {
    await awaitInitialHydration(3000);
    const db = readDb();
    promoteDueScheduledBlogs(db);

    let leadsCount: number | null = null;
    try {
      const supa = getServerSupabaseClient();
      const { count, error } = await supa
        .from(SUPABASE_TABLE_NAME)
        .select('id', { count: 'exact', head: true });
      if (!error && typeof count === 'number') {
        leadsCount = count;
      }
    } catch {
      leadsCount = null;
    }

    const visibleBlogs = db.blogs.filter((b) => !isInternalSystemPostRow(b.id, b.slug));

    res.json({
      stats: {
        totalBlogs: visibleBlogs.length,
        publishedBlogs: visibleBlogs.filter((b) => b.status === 'published').length,
        draftBlogs: visibleBlogs.filter((b) => b.status === 'draft').length,
        pendingBlogs: visibleBlogs.filter((b) => b.status === 'pending_review').length,
        scheduledBlogs: visibleBlogs.filter((b) => b.status === 'scheduled').length,
        categoriesCount: db.categories.length,
        authorsCount: db.authors.length,
        mediaCount: db.media.length,
        leadsCount,
      },
    });
  }));

  // Blogs CRUD
  app.get('/api/admin/blogs', asyncHandler(async (req, res) => {
    await awaitInitialHydration(3000);
    const db = readDb();
    promoteDueScheduledBlogs(db);
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId.trim() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';

    let list = db.blogs
      .filter((b) => !isInternalSystemPostRow(b.id, b.slug))
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    if (status && status !== 'all') {
      list = list.filter((b) => b.status === status);
    }
    if (categoryId && categoryId !== 'all') {
      list = list.filter((b) => b.categoryId === categoryId);
    }
    if (search) {
      list = list.filter(
        (b) =>
          b.title.toLowerCase().includes(search) ||
          b.slug.toLowerCase().includes(search) ||
          b.focusKeyword.toLowerCase().includes(search)
      );
    }
    res.json({ blogs: list });
  }));

  app.get('/api/admin/blogs/:id', asyncHandler(async (req, res) => {
    await awaitInitialHydration(3000);
    const db = readDb();
    promoteDueScheduledBlogs(db);
    const blog = db.blogs.find(
      (b) =>
        (b.id === req.params.id || toSupabasePostUuid(b.id) === req.params.id) &&
        !isInternalSystemPostRow(b.id, b.slug)
    );
    if (!blog) {
      res.status(404).json({ error: 'Blog post not found.' });
      return;
    }
    res.json({ blog });
  }));

  app.post('/api/admin/blogs', asyncHandler(async (req: AuthedRequest, res) => {
    const parsed = blogUpsertSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatBlogZodError(parsed.error) });
      return;
    }

    await awaitInitialHydration(2000);
    const db = readDb();
    const data = parsed.data;
    const cleanSlug = slugify(data.slug || data.title);
    if (!cleanSlug || !isValidSlug(cleanSlug) || cleanSlug.startsWith('__om-cms-')) {
      res.status(400).json({ error: 'Please provide a valid lowercase hyphenated URL slug.' });
      return;
    }
    if (db.blogs.some((b) => b.slug.toLowerCase() === cleanSlug)) {
      res.status(409).json({ error: `Slug "${cleanSlug}" is already in use by another article.` });
      return;
    }

    // Authors can only submit draft or pending_review; editors/super_admin can publish
    let effectiveStatus: BlogStatus = data.status;
    if (req.adminUser?.role === 'author' && (effectiveStatus === 'published' || effectiveStatus === 'scheduled')) {
      effectiveStatus = 'pending_review';
    }
    if (effectiveStatus === 'scheduled') {
      const ts = data.scheduledAt ? new Date(data.scheduledAt).getTime() : NaN;
      if (Number.isNaN(ts)) {
        res.status(400).json({ error: 'Please select a valid publish date and time for a scheduled post.' });
        return;
      }
    }

    const category = db.categories.find((c) => c.id === data.categoryId) || db.categories[0];
    const author = db.authors.find((a) => a.id === data.authorId) || db.authors[0];
    const now = new Date().toISOString();

    const newPost: BlogPost = {
      id: crypto.randomUUID(),
      websiteId: 'manipal',
      title: sanitizePlainText(data.title, 300),
      slug: cleanSlug,
      excerpt: sanitizePlainText(data.excerpt, 1000),
      contentHtml: sanitizeServerHtml(data.contentHtml),
      status: effectiveStatus,
      categoryId: category.id,
      categoryName: category.name,
      categorySlug: category.slug,
      tags: data.tags.map((t) => sanitizePlainText(t, 100)).filter(Boolean),
      authorId: author.id,
      authorName: author.name,
      authorRole: author.role,
      authorBio: author.bio,
      featuredImage: data.featuredImage,
      featuredImageAlt: sanitizePlainText(data.featuredImageAlt, 500),
      featuredImageTitle: sanitizePlainText(data.featuredImageTitle, 300),
      metaTitle: sanitizePlainText(data.metaTitle || data.title, 220),
      metaDescription: sanitizePlainText(data.metaDescription || data.excerpt, 500),
      focusKeyword: sanitizePlainText(data.focusKeyword, 500),
      canonicalUrl: data.canonicalUrl,
      robots: effectiveStatus === 'published' ? data.robots : 'noindex,nofollow',
      ogTitle: sanitizePlainText(data.ogTitle || data.metaTitle || data.title, 220),
      ogDescription: sanitizePlainText(data.ogDescription || data.metaDescription || data.excerpt, 500),
      ogImage: data.ogImage || data.featuredImage || db.settings.defaultOgImage,
      faqs: data.faqs.map((f) => ({
        id: f.id,
        question: sanitizePlainText(f.question, 400),
        answer: sanitizePlainText(f.answer, 3000),
      })),
      ctaEnabled: data.ctaEnabled,
      ctaHeading: sanitizePlainText(data.ctaHeading || db.settings.defaultBlogCtaHeading, 300),
      ctaDescription: sanitizePlainText(
        data.ctaDescription || db.settings.defaultBlogCtaDescription,
        600
      ),
      ctaButtonText: sanitizePlainText(data.ctaButtonText || db.settings.defaultBlogCtaButton, 80),
      inlineFormEnabled: data.inlineFormEnabled,
      publishedAt: effectiveStatus === 'published' ? now : null,
      scheduledAt: effectiveStatus === 'scheduled' ? data.scheduledAt || null : null,
      createdAt: now,
      updatedAt: now,
    };

    removeTombstone(db.deletedBlogIds, newPost.id);
    const removedSlugTombstone = removeTombstone(db.deletedBlogSlugs, cleanSlug, true);
    db.seedInitialized = true;
    db.blogs.unshift(newPost);
    writeDb(db);

    const [cloudSync] = await Promise.all([
      syncBlogToSupabaseIfPermitted(newPost),
      removedSlugTombstone ? syncCmsSystemStateToSupabase(db) : Promise.resolve({ synced: true }),
    ]);

    res.status(201).json({ blog: newPost, cloudSync });
  }));

  app.put('/api/admin/blogs/:id', asyncHandler(async (req: AuthedRequest, res) => {
    const parsed = blogUpsertSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatBlogZodError(parsed.error) });
      return;
    }

    await awaitInitialHydration(2000);
    const db = readDb();
    const idx = db.blogs.findIndex(
      (b) => b.id === req.params.id || toSupabasePostUuid(b.id) === req.params.id
    );
    if (idx === -1) {
      res.status(404).json({ error: 'Blog post not found.' });
      return;
    }

    const existing = db.blogs[idx];
    const data = parsed.data;
    const cleanSlug = slugify(data.slug || data.title);
    if (!cleanSlug || !isValidSlug(cleanSlug) || cleanSlug.startsWith('__om-cms-')) {
      res.status(400).json({ error: 'Please provide a valid lowercase hyphenated URL slug.' });
      return;
    }
    if (db.blogs.some((b) => b.id !== existing.id && b.slug.toLowerCase() === cleanSlug)) {
      res.status(409).json({ error: `Slug "${cleanSlug}" is already in use by another article.` });
      return;
    }

    let effectiveStatus: BlogStatus = data.status;
    if (req.adminUser?.role === 'author' && (effectiveStatus === 'published' || effectiveStatus === 'scheduled')) {
      effectiveStatus = 'pending_review';
    }
    if (effectiveStatus === 'scheduled') {
      const ts = data.scheduledAt ? new Date(data.scheduledAt).getTime() : NaN;
      if (Number.isNaN(ts)) {
        res.status(400).json({ error: 'Please select a valid publish date and time for a scheduled post.' });
        return;
      }
    }

    const category = db.categories.find((c) => c.id === data.categoryId) || db.categories[0];
    const author = db.authors.find((a) => a.id === data.authorId) || db.authors[0];
    const now = new Date().toISOString();

    const updated: BlogPost = {
      ...existing,
      title: sanitizePlainText(data.title, 300),
      slug: cleanSlug,
      excerpt: sanitizePlainText(data.excerpt, 1000),
      contentHtml: sanitizeServerHtml(data.contentHtml),
      status: effectiveStatus,
      categoryId: category.id,
      categoryName: category.name,
      categorySlug: category.slug,
      tags: data.tags.map((t) => sanitizePlainText(t, 100)).filter(Boolean),
      authorId: author.id,
      authorName: author.name,
      authorRole: author.role,
      authorBio: author.bio,
      featuredImage: data.featuredImage,
      featuredImageAlt: sanitizePlainText(data.featuredImageAlt, 500),
      featuredImageTitle: sanitizePlainText(data.featuredImageTitle, 300),
      metaTitle: sanitizePlainText(data.metaTitle || data.title, 220),
      metaDescription: sanitizePlainText(data.metaDescription || data.excerpt, 500),
      focusKeyword: sanitizePlainText(data.focusKeyword, 500),
      canonicalUrl: data.canonicalUrl,
      robots: effectiveStatus === 'published' ? data.robots : 'noindex,nofollow',
      ogTitle: sanitizePlainText(data.ogTitle || data.metaTitle || data.title, 220),
      ogDescription: sanitizePlainText(data.ogDescription || data.metaDescription || data.excerpt, 500),
      ogImage: data.ogImage || data.featuredImage || db.settings.defaultOgImage,
      faqs: data.faqs.map((f) => ({
        id: f.id,
        question: sanitizePlainText(f.question, 400),
        answer: sanitizePlainText(f.answer, 3000),
      })),
      ctaEnabled: data.ctaEnabled,
      ctaHeading: sanitizePlainText(data.ctaHeading || db.settings.defaultBlogCtaHeading, 300),
      ctaDescription: sanitizePlainText(
        data.ctaDescription || db.settings.defaultBlogCtaDescription,
        600
      ),
      ctaButtonText: sanitizePlainText(data.ctaButtonText || db.settings.defaultBlogCtaButton, 80),
      inlineFormEnabled: data.inlineFormEnabled,
      publishedAt:
        effectiveStatus === 'published' ? existing.publishedAt || now : existing.publishedAt,
      scheduledAt: effectiveStatus === 'scheduled' ? data.scheduledAt || null : null,
      updatedAt: now,
    };

    removeTombstone(db.deletedBlogIds, updated.id);
    const removedSlugTombstone = removeTombstone(db.deletedBlogSlugs, cleanSlug, true);
    db.seedInitialized = true;
    db.blogs[idx] = updated;
    writeDb(db);

    const [cloudSync] = await Promise.all([
      syncBlogToSupabaseIfPermitted(updated),
      removedSlugTombstone ? syncCmsSystemStateToSupabase(db) : Promise.resolve({ synced: true }),
    ]);

    res.json({ blog: updated, cloudSync });
  }));

  app.patch(
    '/api/admin/blogs/:id/status',
    requireRoles('super_admin', 'editor'),
    asyncHandler(async (req, res) => {
      const schema = z.object({
        status: z.enum(['draft', 'pending_review', 'published', 'scheduled']),
        scheduledAt: z.string().nullable().optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid status payload.' });
        return;
      }

      const db = readDb();
      const post = db.blogs.find(
        (b) => b.id === req.params.id || toSupabasePostUuid(b.id) === req.params.id
      );
      if (!post) {
        res.status(404).json({ error: 'Blog post not found.' });
        return;
      }

      if (parsed.data.status === 'scheduled') {
        const ts = parsed.data.scheduledAt ? new Date(parsed.data.scheduledAt).getTime() : NaN;
        if (Number.isNaN(ts)) {
          res.status(400).json({ error: 'A valid scheduledAt ISO date is required.' });
          return;
        }
      }

      const now = new Date().toISOString();
      post.status = parsed.data.status;
      post.updatedAt = now;
      if (parsed.data.status === 'published') {
        post.publishedAt = post.publishedAt || now;
        post.robots = 'index,follow';
      } else if (parsed.data.status === 'scheduled') {
        post.scheduledAt = new Date(parsed.data.scheduledAt!).toISOString();
        post.robots = 'noindex,nofollow';
      } else {
        post.robots = 'noindex,nofollow';
      }

      writeDb(db);
      const cloudSync = await syncBlogToSupabaseIfPermitted(post);
      res.json({ blog: post, cloudSync });
    })
  );

  app.post('/api/admin/blogs/:id/duplicate', asyncHandler(async (req, res) => {
    const db = readDb();
    const src = db.blogs.find(
      (b) => b.id === req.params.id || toSupabasePostUuid(b.id) === req.params.id
    );
    if (!src) {
      res.status(404).json({ error: 'Blog post not found.' });
      return;
    }

    let copySlug = `${src.slug}-copy`;
    let n = 2;
    while (db.blogs.some((b) => b.slug === copySlug)) {
      copySlug = `${src.slug}-copy-${n++}`;
    }

    const now = new Date().toISOString();
    const dup: BlogPost = {
      ...src,
      id: crypto.randomUUID(),
      title: `${src.title} (Copy)`,
      slug: copySlug,
      status: 'draft',
      robots: 'noindex,nofollow',
      publishedAt: null,
      scheduledAt: null,
      createdAt: now,
      updatedAt: now,
    };
    removeTombstone(db.deletedBlogSlugs, copySlug, true);
    db.seedInitialized = true;
    db.blogs.unshift(dup);
    writeDb(db);
    const cloudSync = await syncBlogToSupabaseIfPermitted(dup);
    res.status(201).json({ blog: dup, cloudSync });
  }));

  app.delete('/api/admin/blogs/:id', requireRoles('super_admin', 'editor'), asyncHandler(async (req, res) => {
    await awaitInitialHydration(2000);
    const db = readDb();
    const target = db.blogs.find(
      (b) => b.id === req.params.id || toSupabasePostUuid(b.id) === req.params.id
    );
    if (!target) {
      res.status(404).json({ error: 'Blog post not found.' });
      return;
    }

    const targetSlugLower = target.slug.toLowerCase();
    addTombstone(db.deletedBlogIds, target.id);
    addTombstone(db.deletedBlogIds, toSupabasePostUuid(target.id));
    addTombstone(db.deletedBlogSlugs, targetSlugLower, true);
    db.seedInitialized = true;
    db.blogs = db.blogs.filter(
      (b) => b.id !== target.id && b.slug.toLowerCase() !== targetSlugLower
    );
    writeDb(db);

    const [cloudSync] = await Promise.all([
      deleteBlogFromSupabaseIfPermitted(target.id, target.slug),
      syncCmsSystemStateToSupabase(db),
    ]);
    res.json({ ok: true, cloudSync });
  }));

  // Categories CRUD
  app.get('/api/admin/categories', asyncHandler(async (_req, res) => {
    await awaitInitialHydration(3000);
    const db = readDb();
    res.json({ categories: db.categories });
  }));

  app.post('/api/admin/categories', requireRoles('super_admin', 'editor'), asyncHandler(async (req, res) => {
    const schema = z.object({
      name: z.string().trim().min(2).max(100),
      slug: z.string().trim().max(120).optional(),
      description: z.string().trim().max(400).default(''),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid category name is required.' });
      return;
    }
    const db = readDb();
    const cleanSlug = slugify(parsed.data.slug || parsed.data.name);
    if (!cleanSlug || db.categories.some((c) => c.slug === cleanSlug)) {
      res.status(409).json({ error: 'Category slug already exists or is invalid.' });
      return;
    }
    const cat = {
      id: `cat-${crypto.randomUUID().slice(0, 8)}`,
      name: sanitizePlainText(parsed.data.name, 100),
      slug: cleanSlug,
      description: sanitizePlainText(parsed.data.description, 400),
      createdAt: new Date().toISOString(),
    };
    db.categories.push(cat);
    db.seedInitialized = true;
    db.settings.updatedAt = new Date().toISOString();
    writeDb(db);
    await syncCmsSystemStateToSupabase(db);
    res.status(201).json({ category: cat });
  }));

  app.put('/api/admin/categories/:id', requireRoles('super_admin', 'editor'), asyncHandler(async (req, res) => {
    const schema = z.object({
      name: z.string().trim().min(2).max(100),
      slug: z.string().trim().min(2).max(120),
      description: z.string().trim().max(400).default(''),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid category payload.' });
      return;
    }
    const db = readDb();
    const cat = db.categories.find((c) => c.id === req.params.id);
    if (!cat) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    const cleanSlug = slugify(parsed.data.slug || parsed.data.name);
    if (db.categories.some((c) => c.id !== cat.id && c.slug === cleanSlug)) {
      res.status(409).json({ error: 'Another category already uses that slug.' });
      return;
    }
    cat.name = sanitizePlainText(parsed.data.name, 100);
    cat.slug = cleanSlug;
    cat.description = sanitizePlainText(parsed.data.description, 400);
    const affectedBlogs: BlogPost[] = [];
    for (const b of db.blogs) {
      if (b.categoryId === cat.id) {
        b.categoryName = cat.name;
        b.categorySlug = cat.slug;
        b.updatedAt = new Date().toISOString();
        affectedBlogs.push(b);
      }
    }
    db.seedInitialized = true;
    db.settings.updatedAt = new Date().toISOString();
    writeDb(db);
    await Promise.all([
      syncCmsSystemStateToSupabase(db),
      ...affectedBlogs.map((b) => syncBlogToSupabaseIfPermitted(b)),
    ]);
    res.json({ category: cat });
  }));

  app.delete('/api/admin/categories/:id', requireRoles('super_admin', 'editor'), asyncHandler(async (req, res) => {
    const db = readDb();
    if (db.categories.length <= 1) {
      res.status(400).json({ error: 'At least one category must remain.' });
      return;
    }
    const fallback = db.categories.find((c) => c.id !== req.params.id);
    const exists = db.categories.some((c) => c.id === req.params.id);
    if (!exists || !fallback) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    db.categories = db.categories.filter((c) => c.id !== req.params.id);
    const affectedBlogs: BlogPost[] = [];
    for (const b of db.blogs) {
      if (b.categoryId === req.params.id) {
        b.categoryId = fallback.id;
        b.categoryName = fallback.name;
        b.categorySlug = fallback.slug;
        b.updatedAt = new Date().toISOString();
        affectedBlogs.push(b);
      }
    }
    db.seedInitialized = true;
    db.settings.updatedAt = new Date().toISOString();
    writeDb(db);
    await Promise.all([
      syncCmsSystemStateToSupabase(db),
      ...affectedBlogs.map((b) => syncBlogToSupabaseIfPermitted(b)),
    ]);
    res.json({ ok: true });
  }));

  // Authors CRUD
  app.get('/api/admin/authors', asyncHandler(async (_req, res) => {
    await awaitInitialHydration(3000);
    const db = readDb();
    res.json({ authors: db.authors });
  }));

  app.post('/api/admin/authors', requireRoles('super_admin', 'editor'), asyncHandler(async (req, res) => {
    const schema = z.object({
      name: z.string().trim().min(2).max(120),
      role: z.string().trim().min(2).max(120),
      bio: z.string().trim().max(500).default(''),
      avatarUrl: z.string().trim().max(600).default('').refine(isSafeUrlOrPath, 'Invalid avatar URL'),
      email: z.string().trim().email().or(z.literal('')).default(''),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Author name and role are required.' });
      return;
    }
    const db = readDb();
    const author = {
      id: `auth-${crypto.randomUUID().slice(0, 8)}`,
      name: sanitizePlainText(parsed.data.name, 120),
      role: sanitizePlainText(parsed.data.role, 120),
      bio: sanitizePlainText(parsed.data.bio, 500),
      avatarUrl: parsed.data.avatarUrl,
      email: parsed.data.email,
      createdAt: new Date().toISOString(),
    };
    db.authors.push(author);
    db.seedInitialized = true;
    db.settings.updatedAt = new Date().toISOString();
    writeDb(db);
    await syncCmsSystemStateToSupabase(db);
    res.status(201).json({ author });
  }));

  app.put('/api/admin/authors/:id', requireRoles('super_admin', 'editor'), asyncHandler(async (req, res) => {
    const schema = z.object({
      name: z.string().trim().min(2).max(120),
      role: z.string().trim().min(2).max(120),
      bio: z.string().trim().max(500).default(''),
      avatarUrl: z.string().trim().max(600).default('').refine(isSafeUrlOrPath, 'Invalid avatar URL'),
      email: z.string().trim().email().or(z.literal('')).default(''),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid author details.' });
      return;
    }
    const db = readDb();
    const author = db.authors.find((a) => a.id === req.params.id);
    if (!author) {
      res.status(404).json({ error: 'Author not found.' });
      return;
    }
    author.name = sanitizePlainText(parsed.data.name, 120);
    author.role = sanitizePlainText(parsed.data.role, 120);
    author.bio = sanitizePlainText(parsed.data.bio, 500);
    author.avatarUrl = parsed.data.avatarUrl;
    author.email = parsed.data.email;
    const affectedBlogs: BlogPost[] = [];
    for (const b of db.blogs) {
      if (b.authorId === author.id) {
        b.authorName = author.name;
        b.authorRole = author.role;
        b.authorBio = author.bio;
        b.updatedAt = new Date().toISOString();
        affectedBlogs.push(b);
      }
    }
    db.seedInitialized = true;
    db.settings.updatedAt = new Date().toISOString();
    writeDb(db);
    await Promise.all([
      syncCmsSystemStateToSupabase(db),
      ...affectedBlogs.map((b) => syncBlogToSupabaseIfPermitted(b)),
    ]);
    res.json({ author });
  }));

  app.delete('/api/admin/authors/:id', requireRoles('super_admin', 'editor'), asyncHandler(async (req, res) => {
    const db = readDb();
    if (db.authors.length <= 1) {
      res.status(400).json({ error: 'At least one author profile must remain.' });
      return;
    }
    const fallback = db.authors.find((a) => a.id !== req.params.id);
    if (!fallback || !db.authors.some((a) => a.id === req.params.id)) {
      res.status(404).json({ error: 'Author not found.' });
      return;
    }
    db.authors = db.authors.filter((a) => a.id !== req.params.id);
    const affectedBlogs: BlogPost[] = [];
    for (const b of db.blogs) {
      if (b.authorId === req.params.id) {
        b.authorId = fallback.id;
        b.authorName = fallback.name;
        b.authorRole = fallback.role;
        b.authorBio = fallback.bio;
        b.updatedAt = new Date().toISOString();
        affectedBlogs.push(b);
      }
    }
    db.seedInitialized = true;
    db.settings.updatedAt = new Date().toISOString();
    writeDb(db);
    await Promise.all([
      syncCmsSystemStateToSupabase(db),
      ...affectedBlogs.map((b) => syncBlogToSupabaseIfPermitted(b)),
    ]);
    res.json({ ok: true });
  }));

  // Media Library
  app.get('/api/admin/media', asyncHandler(async (_req, res) => {
    await awaitInitialHydration(3000);
    const db = readDb();
    res.json({
      media: db.media.map(({ dataUrl: _omit, ...rest }) => rest),
    });
  }));

  app.post('/api/admin/media', asyncHandler(async (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkUploadRateLimit(ip)) {
      res.status(429).json({ error: 'Upload rate limit reached. Please wait a few minutes.' });
      return;
    }

    const schema = z.object({
      filename: z.string().trim().min(1).max(160),
      dataUrl: z.string().min(30),
      alt: z.string().trim().max(300).default(''),
      title: z.string().trim().max(200).default(''),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid image upload payload.' });
      return;
    }

    const match = parsed.data.dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      res.status(400).json({ error: 'Only PNG, JPG, WEBP, and GIF images are allowed.' });
      return;
    }

    const mimeType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
    const extMap: Record<string, string> = {
      'image/png': '.png',
      'image/jpeg': '.jpg',
      'image/webp': '.webp',
      'image/gif': '.gif',
    };
    const ext = extMap[mimeType] || '.png';
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.byteLength > 5 * 1024 * 1024) {
      res.status(413).json({ error: 'Image must be smaller than 5 MB.' });
      return;
    }
    if (!hasValidImageMagicBytes(buffer, mimeType)) {
      res.status(400).json({ error: 'File contents do not match the declared image format.' });
      return;
    }

    const baseName = slugify(parsed.data.filename.replace(/\.[^.]+$/, '')) || 'image';
    const finalName = `${baseName}-${crypto.randomBytes(4).toString('hex')}${ext}`;
    const destPath = path.resolve(UPLOAD_ROOT, finalName);
    if (!destPath.startsWith(UPLOAD_ROOT + path.sep)) {
      res.status(400).json({ error: 'Invalid file path.' });
      return;
    }

    fs.writeFileSync(destPath, buffer);
    // Upload permanently to Supabase Storage CDN so images NEVER vanish across restarts or deploys
    const storageRes = await uploadBufferToSupabaseStorage(finalName, buffer, mimeType);
    const permanentUrl = storageRes.ok && storageRes.url ? storageRes.url : `/uploads/media/${finalName}`;
    const db = readDb();
    const asset: MediaAsset = {
      id: `media-${crypto.randomUUID().slice(0, 8)}`,
      filename: finalName,
      url: permanentUrl,
      dataUrl: !storageRes.ok && buffer.byteLength <= 4_500_000 ? parsed.data.dataUrl : undefined,
      alt: sanitizePlainText(parsed.data.alt || baseName.replace(/-/g, ' '), 300),
      title: sanitizePlainText(parsed.data.title || baseName.replace(/-/g, ' '), 200),
      mimeType,
      sizeBytes: buffer.byteLength,
      createdAt: new Date().toISOString(),
    };
    removeTombstone(db.deletedMediaIds, asset.id);
    db.seedInitialized = true;
    db.media.unshift(asset);
    writeDb(db);
    const cloudSync: CloudSyncResult = storageRes.ok
      ? { synced: true }
      : await syncMediaToSupabaseIfPermitted(asset);
    if (storageRes.ok) {
      void syncCmsSystemStateToSupabase(db);
    }
    const { dataUrl: _omit, ...publicAsset } = asset;
    res.status(201).json({ asset: publicAsset, cloudSync });
  }));

  app.delete('/api/admin/media/:id', requireRoles('super_admin', 'editor'), asyncHandler(async (req, res) => {
    const db = readDb();
    const target = db.media.find((m) => m.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Media item not found.' });
      return;
    }
    if (target.url.startsWith('/uploads/media/')) {
      const fileName = target.url.replace('/uploads/media/', '');
      const fullPath = path.resolve(UPLOAD_ROOT, fileName);
      if (fullPath.startsWith(UPLOAD_ROOT + path.sep) && fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
      }
    } else if (/^[a-z0-9._-]+$/i.test(target.filename)) {
      const fullPath = path.resolve(UPLOAD_ROOT, target.filename);
      if (fullPath.startsWith(UPLOAD_ROOT + path.sep) && fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
      }
    }
    addTombstone(db.deletedMediaIds, target.id);
    db.seedInitialized = true;
    db.media = db.media.filter((m) => m.id !== req.params.id);
    writeDb(db);
    await Promise.all([
      deleteFromSupabaseStorage(target.filename),
      deleteMediaFromSupabaseIfPermitted(req.params.id),
      syncCmsSystemStateToSupabase(db),
    ]);
    res.json({ ok: true });
  }));

  // Settings
  app.get('/api/admin/settings', asyncHandler(async (_req, res) => {
    await awaitInitialHydration(3000);
    const db = readDb();
    res.json({ settings: db.settings });
  }));

  app.put('/api/admin/settings', requireRoles('super_admin', 'editor'), asyncHandler(async (req, res) => {
    const schema = z.object({
      siteTagline: z.string().trim().min(5).max(300),
      defaultCanonicalBase: z
        .string()
        .trim()
        .url()
        .max(300)
        .refine((u) => /^https?:\/\//i.test(u), 'Canonical base URL must start with http:// or https://'),
      defaultOgImage: z
        .string()
        .trim()
        .max(500)
        .refine(isSafeUrlOrPath, 'Invalid default OG image URL'),
      counsellorPhone: z.string().trim().max(40),
      counsellorEmail: z.string().trim().email().max(160),
      defaultBlogCtaHeading: z.string().trim().min(3).max(200),
      defaultBlogCtaDescription: z.string().trim().max(400),
      defaultBlogCtaButton: z.string().trim().min(2).max(60),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid settings' });
      return;
    }
    const db = readDb();
    db.settings = {
      ...db.settings,
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    db.seedInitialized = true;
    writeDb(db);
    await syncCmsSystemStateToSupabase(db);
    res.json({ settings: db.settings });
  }));

  // Single-Owner Admin Enforcement (additional team/admin accounts disabled)
  app.get('/api/admin/team', requireRoles('super_admin'), (_req, res) => {
    const db = readDb();
    res.json({ admins: db.admins.slice(0, 1).map(toPublicAdmin) });
  });

  app.post('/api/admin/team', requireRoles('super_admin'), (_req, res) => {
    res.status(403).json({
      error: 'Single-admin mode is active. Additional admin or user accounts cannot be created on this website.',
    });
  });

  // Centralized Supabase Cloud Persistence Status
  app.get('/api/admin/supabase-status', async (_req, res) => {
    const supa = getServerSupabaseClient();
    const hasServiceRole = Boolean(SUPABASE_SERVICE_ROLE_KEY);
    let leadsReadable = false;
    let extendedColumnsPresent = false;
    let blogsExtendedColumnsPresent = false;
    let mediaTablePresent = false;
    let diagnosticMessage = '';

    try {
      const { error: coreErr } = await supa.from(SUPABASE_TABLE_NAME).select('id,name,email,phone,course,created_at').limit(1);
      leadsReadable = !coreErr;
      if (coreErr) diagnosticMessage = coreErr.message;

      const { error: extErr } = await supa
        .from(SUPABASE_TABLE_NAME)
        .select('id,university_slug,source_type,source_blog_slug,status')
        .limit(1);
      extendedColumnsPresent = !extErr;

      const { error: blogExtErr } = await supa
        .from('blog_posts')
        .select('id,featured_image_url,tags,faqs,cta_title,cta_enabled')
        .limit(1);
      blogsExtendedColumnsPresent = !blogExtErr;

      const { error: mediaErr } = await supa
        .from('blog_media')
        .select('id')
        .limit(1);
      mediaTablePresent = !mediaErr;
    } catch (err) {
      diagnosticMessage = err instanceof Error ? err.message : 'Connection failed';
    }

    res.json({
      supabaseUrl: SUPABASE_URL,
      hasServiceRole,
      leadsReadable,
      extendedColumnsPresent,
      blogsExtendedColumnsPresent: blogsExtendedColumnsPresent || hasServiceRole,
      mediaTablePresent: mediaTablePresent || hasServiceRole,
      blogsCloudPersisted: hasServiceRole,
      diagnosticMessage,
    });
  });

  app.get('/api/admin/leads', async (req, res) => {
    const supa = getServerSupabaseClient();
    try {
      const { data, error } = await supa
        .from(SUPABASE_TABLE_NAME)
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500);

      if (error) {
        res.status(502).json({
          error: error.message,
          needsServiceRoleOrRls: !SUPABASE_SERVICE_ROLE_KEY,
          leads: [],
        });
        return;
      }

      const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
      const sourceType = typeof req.query.sourceType === 'string' ? req.query.sourceType.trim().toLowerCase() : '';
      const status = typeof req.query.status === 'string' ? req.query.status.trim().toLowerCase() : '';

      let rows = (data || []) as LeadRecord[];
      if (search) {
        rows = rows.filter(
          (r) =>
            (r.name || '').toLowerCase().includes(search) ||
            (r.email || '').toLowerCase().includes(search) ||
            (r.phone || '').toLowerCase().includes(search) ||
            (r.course || '').toLowerCase().includes(search) ||
            (r.website_source || '').toLowerCase().includes(search) ||
            (r.message || '').toLowerCase().includes(search) ||
            (r.source_blog_title || '').toLowerCase().includes(search)
        );
      }
      if (sourceType && sourceType !== 'all') {
        rows = rows.filter((r) => {
          if (r.source_type) return r.source_type.toLowerCase() === sourceType;
          return (r.message || '').toLowerCase().includes(`source: ${sourceType}`);
        });
      }
      if (status && status !== 'all') {
        rows = rows.filter((r) => (r.status || 'new').toLowerCase() === status);
      }

      res.json({ leads: rows });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to fetch leads from Supabase',
        leads: [],
      });
    }
  });

  app.patch('/api/admin/leads/:id', asyncHandler(async (req, res) => {
    const schema = z.object({
      status: z.enum(['new', 'contacted', 'qualified', 'enrolled', 'archived']),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid status value.' });
      return;
    }

    const supa = getServerSupabaseClient();
    const { error } = await supa
      .from(SUPABASE_TABLE_NAME)
      .update({ status: parsed.data.status })
      .eq('id', req.params.id);

    if (error) {
      res.status(400).json({
        error:
          error.message ||
          'Unable to update lead status. Ensure SUPABASE_SERVICE_ROLE_KEY is configured in your server environment.',
      });
      return;
    }
    res.json({ ok: true });
  }));

  app.get('/api/admin/leads/export', asyncHandler(async (_req, res) => {
    const supa = getServerSupabaseClient();
    const { data, error } = await supa
      .from(SUPABASE_TABLE_NAME)
      .select('*')
      .order('created_at', { ascending: false })
      .limit(2000);

    if (error) {
      res.status(502).json({ error: error.message });
      return;
    }

    const rows = (data || []) as LeadRecord[];
    const headers = [
      'id',
      'ref_id',
      'name',
      'email',
      'phone',
      'course',
      'website_source',
      'university_name',
      'source_type',
      'source_page',
      'source_blog_title',
      'form_name',
      'message',
      'status',
      'created_at',
    ];
    const escapeCsv = (val: unknown) => {
      const s = String(val ?? '').replace(/"/g, '""');
      return `"${s}"`;
    };
    const csv = [
      headers.join(','),
      ...rows.map((r) => headers.map((h) => escapeCsv((r as unknown as Record<string, unknown>)[h])).join(',')),
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="online-manipal-leads.csv"');
    res.send(csv);
  }));

  // JSON 404 for unmatched API endpoints
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // --------------------------------------------------------------------------
  // VITE DEV MIDDLEWARE OR PRODUCTION STATIC SERVE + SSR ROUTE SEO
  // --------------------------------------------------------------------------
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.get('*', async (req, res, next) => {
      if (
        req.path.startsWith('/api') ||
        req.path.startsWith('/@') ||
        req.path.startsWith('/src/') ||
        req.path.startsWith('/node_modules/') ||
        /\.[a-z0-9]{2,6}$/i.test(req.path)
      ) {
        next();
        return;
      }
      try {
        if (req.path.startsWith('/blogs/')) {
          await awaitInitialHydration(1000);
        }
        const indexPath = path.resolve(process.cwd(), 'index.html');
        const rawHtml = fs.readFileSync(indexPath, 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const { html: seoHtml, statusCode } = injectRouteSeoHtml(transformed, req);
        res.status(statusCode).setHeader('Content-Type', 'text/html; charset=utf-8').setHeader('Cache-Control', 'no-cache').send(seoHtml);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const distIndexHtmlPath = path.join(distDir, 'index.html');
    const cachedDistIndexHtml = fs.existsSync(distIndexHtmlPath)
      ? fs.readFileSync(distIndexHtmlPath, 'utf-8')
      : '';

    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '365d',
        immutable: true,
      })
    );
    app.use(
      express.static(distDir, {
        index: false,
        maxAge: '7d',
      })
    );
    app.get('*', asyncHandler(async (req, res) => {
      if (!cachedDistIndexHtml) {
        res.status(404).send('Production build not found.');
        return;
      }
      if (req.path.startsWith('/blogs/')) {
        await awaitInitialHydration(1000);
      }
      const { html: seoHtml, statusCode } = injectRouteSeoHtml(cachedDistIndexHtml, req);
      res.status(statusCode).setHeader('Content-Type', 'text/html; charset=utf-8').setHeader('Cache-Control', 'no-cache').send(seoHtml);
    }));
  }

  // Centralized JSON & Server Error Middleware (prevents stack trace exposure & JSON parse crashes)
  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    const errObj = err as { type?: string; status?: number; message?: string };
    if (errObj?.type === 'entity.parse.failed' || err instanceof SyntaxError) {
      res.status(400).json({ error: 'Malformed JSON request body.' });
      return;
    }
    if (errObj?.type === 'entity.too.large' || errObj?.status === 413) {
      res.status(413).json({ error: 'Request payload exceeds maximum allowed size.' });
      return;
    }
    console.error(`[server-error] ${req.method} ${req.path}:`, err instanceof Error ? err.message : 'Unknown error');
    if (req.path.startsWith('/api')) {
      res.status(500).json({ error: 'Internal server error.' });
      return;
    }
    res.status(500).send('Internal server error.');
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Online Manipal CMS & Web Server listening on http://0.0.0.0:${PORT}`);
    // Non-blocking background cloud hydration so port binding and /api/health respond immediately
    void (async () => {
      await hydrateCmsFromSupabase();
      await hydrateSingleAdminFromSupabase(readDb(), true);
    })();
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
