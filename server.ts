import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import {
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
import { COURSES } from './src/data/manipalData.ts';
import type { BlogPost, BlogStatus, LeadRecord } from './src/types/cms.ts';

dotenv.config();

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

// Per-IP login rate limiter
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
function checkLoginRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60_000 });
    return true;
  }
  if (entry.count >= 25) return false;
  entry.count += 1;
  return true;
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

  const user = db.admins.find((a) => a.id === session.adminId);
  if (!user) return null;
  return { user, tokenHash };
}

function requireCsrfOnCookieMutations(req: Request, res: Response, next: NextFunction): void {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    next();
    return;
  }

  // Verify Origin if browser sent one
  const originHeader = req.headers.origin;
  if (originHeader) {
    const reqHost = (req.headers['x-forwarded-host'] as string) || req.get('host') || '';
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
    const fullRow = {
      id: admin.id,
      website_id: 'manipal',
      name: admin.name,
      email: admin.email.toLowerCase(),
      role: 'super_admin',
      password_hash: admin.passwordHash,
      password_salt: admin.passwordSalt,
      recovery_hash: admin.recoveryHash,
      created_at: admin.createdAt,
    };
    const { error } = await supa.from('blog_admins').upsert([fullRow], { onConflict: 'id' });
    if (error) {
      await supa
        .from('blog_admins')
        .upsert([{ website_id: 'manipal', email: admin.email.toLowerCase(), role: 'super_admin' }]);
    }
  } catch {
    // Non-blocking cloud admin sync
  }
}

async function hydrateSingleAdminFromSupabase(db: ReturnType<typeof readDb>): Promise<void> {
  if (db.admins.length > 0 || !SUPABASE_SERVICE_ROLE_KEY) return;
  try {
    const supa = getServerSupabaseClient();
    const { data, error } = await supa
      .from('blog_admins')
      .select('*')
      .eq('website_id', 'manipal')
      .limit(1);
    if (error || !data || data.length === 0) return;
    const row = data[0] as Record<string, unknown>;
    if (
      typeof row.email === 'string' &&
      typeof row.password_hash === 'string' &&
      typeof row.password_salt === 'string' &&
      typeof row.recovery_hash === 'string' &&
      row.password_hash &&
      row.password_salt
    ) {
      db.admins.push({
        id: typeof row.id === 'string' && row.id ? row.id : `adm-${crypto.randomUUID()}`,
        name: typeof row.name === 'string' && row.name ? row.name : 'Online Manipal Admin',
        email: row.email.toLowerCase(),
        role: 'super_admin',
        passwordHash: row.password_hash,
        passwordSalt: row.password_salt,
        recoveryHash: row.recovery_hash,
        createdAt:
          typeof row.created_at === 'string' && row.created_at
            ? row.created_at
            : new Date().toISOString(),
      });
      writeDb(db);
    }
  } catch {
    // Non-blocking cloud admin hydrate
  }
}

async function syncBlogToSupabaseIfPermitted(blog: BlogPost): Promise<void> {
  if (!SUPABASE_SERVICE_ROLE_KEY) return;
  try {
    const supa = getServerSupabaseClient();
    await supa.from('websites').upsert([{ website_id: 'manipal' }], { onConflict: 'website_id' });
    await supa.from('blog_posts').upsert(
      [
        {
          id: blog.id,
          website_id: 'manipal',
          title: blog.title,
          slug: blog.slug,
          excerpt: blog.excerpt,
          content: blog.contentHtml,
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
  } catch {
    // Non-blocking remote mirror
  }
}

function getBaseOrigin(req: Request): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && envUrl.startsWith('http')) return envUrl.replace(/\/+$/, '');
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
  const host = (req.headers['x-forwarded-host'] as string) || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`.replace(/\/+$/, '');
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

function resolveRouteSeo(req: Request) {
  const origin = getBaseOrigin(req);
  const cleanPath = (req.path || '/').replace(/\/+$/, '') || '/';
  const defaultImg = `${origin}/assets/aistudio/image_b7777927.png`;

  if (cleanPath === '/admin' || cleanPath.startsWith('/admin/')) {
    return {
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
      return {
        title: `${course.shortTag} — ${course.title} (${course.universityId}) | Online Manipal`,
        description: `${course.overview} Duration: ${course.duration}. Fee: ${course.feeInr}. ${course.accreditation}. Apply online now.`,
        canonical: `${origin}/courses/${course.id}`,
        robots: 'index,follow',
        ogType: 'website',
        ogImage: ogImg,
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'Course',
            name: `${course.shortTag} — ${course.title}`,
            description: course.overview,
            provider: {
              '@type': 'EducationalOrganization',
              name: course.universityName,
              sameAs: origin,
            },
            educationalCredentialAwarded: course.title,
            timeRequired: course.duration,
            offers: {
              '@type': 'Offer',
              category: course.category,
              priceCurrency: 'INR',
              price: numericFee,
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
                item: `${origin}/courses/${course.id}`,
              },
            ],
          },
        ],
      };
    }
  }

  if (cleanPath === '/blogs') {
    return {
      title: 'Online Manipal Blogs — Career Guides, Rankings & Degree Insights',
      description:
        'Explore expert guides on UGC-entitled Online MBA, MCA, MSc, BBA, BCA, BCom degrees, NIRF rankings, AI careers, and admission advice from Online Manipal.',
      canonical: `${origin}/blogs/`,
      robots: 'index,follow',
      ogType: 'website',
      ogImage: defaultImg,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
            { '@type': 'ListItem', position: 2, name: 'Blogs', item: `${origin}/blogs/` },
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
      return {
        title: `${cat.name} Blogs — Online Manipal Career & Degree Insights`,
        description:
          cat.description ||
          'Explore expert guides on UGC-entitled Online MBA, MCA, MSc, BBA, BCA, BCom degrees, rankings, and career updates.',
        canonical: `${origin}/blogs/category/${cat.slug}/`,
        robots: 'index,follow',
        ogType: 'website',
        ogImage: defaultImg,
        jsonLd: [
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
                item: `${origin}/blogs/category/${cat.slug}/`,
              },
            ],
          },
        ],
      };
    }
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
      const canonical = post.canonicalUrl?.trim() || `${origin}/blogs/${post.slug}/`;
      const imgRaw = post.ogImage || post.featuredImage;
      const ogImg = imgRaw
        ? imgRaw.startsWith('http')
          ? imgRaw
          : `${origin}${imgRaw.startsWith('/') ? '' : '/'}${imgRaw}`
        : defaultImg;
      return {
        title: post.metaTitle || post.title,
        description: post.metaDescription || post.excerpt,
        canonical,
        robots: post.robots || 'index,follow',
        ogType: 'article',
        ogImage: ogImg,
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: post.metaTitle || post.title,
            description: post.metaDescription || post.excerpt,
            image: ogImg,
            datePublished: post.publishedAt || post.createdAt,
            dateModified: post.updatedAt,
            author: { '@type': 'Person', name: post.authorName },
            publisher: { '@type': 'Organization', name: 'Online Manipal' },
            mainEntityOfPage: canonical,
          },
        ],
      };
    }
  }

  return {
    title: 'Online Manipal — UGC-Entitled Online Degrees & Courses',
    description:
      'Explore UGC-entitled online MBA, MCA, MSc, MCom, BBA, BCA, BA, BCom degrees and executive certifications from Manipal universities (MAHE, MUJ, SMU).',
    canonical: cleanPath === '/' ? `${origin}/` : `${origin}${cleanPath}`,
    robots: cleanPath === '/' ? 'index,follow' : 'noindex,nofollow',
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
      },
    ],
  };
}

function injectRouteSeoHtml(html: string, req: Request): string {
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
  }
  return out;
}

const COMPRESSIBLE_CONTENT_TYPE =
  /^(text\/|application\/(javascript|x-javascript|json|xml|rss\+xml|atom\+xml)|image\/svg\+xml)/i;

function gzipMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (req.method !== 'GET' && req.method !== 'POST') {
    next();
    return;
  }
  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  if (!/\bgzip\b/i.test(acceptEncoding)) {
    next();
    return;
  }

  let decided = false;
  let gzip: zlib.Gzip | null = null;
  const origWrite = res.write.bind(res);
  const origEnd = res.end.bind(res);

  function decide() {
    if (decided) return;
    decided = true;
    const status = res.statusCode;
    const existingEnc = res.getHeader('Content-Encoding');
    const ctype = String(res.getHeader('Content-Type') || '');
    const clenHeader = res.getHeader('Content-Length');
    const clen = typeof clenHeader === 'number' ? clenHeader : Number(clenHeader);

    const canCompress =
      !existingEnc &&
      status !== 204 &&
      status !== 304 &&
      COMPRESSIBLE_CONTENT_TYPE.test(ctype) &&
      (Number.isNaN(clen) || clen === 0 || clen >= 1024);

    if (!canCompress) return;

    res.removeHeader('Content-Length');
    res.setHeader('Content-Encoding', 'gzip');
    res.setHeader('Vary', 'Accept-Encoding');

    const stream = zlib.createGzip({ level: 6 });
    gzip = stream;
    stream.on('data', (chunk: Buffer) => {
      origWrite(chunk);
    });
    stream.on('end', () => {
      origEnd();
    });
    stream.on('error', () => {
      gzip = null;
    });
  }

  res.write = ((chunk: unknown, encodingOrCb?: unknown, cb?: unknown) => {
    decide();
    if (gzip) {
      return gzip.write(chunk as Buffer | string, encodingOrCb as BufferEncoding, cb as () => void);
    }
    return origWrite(chunk as Buffer | string, encodingOrCb as BufferEncoding, cb as () => void);
  }) as typeof res.write;

  res.end = ((chunk?: unknown, encodingOrCb?: unknown, cb?: unknown) => {
    decide();
    if (gzip) {
      if (typeof chunk === 'function') {
        gzip.end(chunk as () => void);
      } else if (chunk !== undefined) {
        gzip.end(chunk as Buffer | string, encodingOrCb as BufferEncoding, cb as () => void);
      } else {
        gzip.end();
      }
      return res;
    }
    return origEnd(chunk as Buffer | string, encodingOrCb as BufferEncoding, cb as () => void);
  }) as typeof res.end;

  next();
}

const blogUpsertSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(220),
  slug: z.string().trim().min(2).max(140),
  excerpt: z.string().trim().max(600).default(''),
  contentHtml: z.string().min(1, 'Article content is required').max(250_000),
  status: z.enum(['draft', 'pending_review', 'published', 'scheduled']).default('draft'),
  categoryId: z.string().trim().min(1),
  tags: z.array(z.string().trim().max(50)).max(20).default([]),
  authorId: z.string().trim().min(1),
  featuredImage: z
    .string()
    .trim()
    .max(600)
    .default('')
    .refine(isSafeUrlOrPath, 'Featured image must use https://, http://, or a safe /path'),
  featuredImageAlt: z.string().trim().max(300).default(''),
  featuredImageTitle: z.string().trim().max(200).default(''),
  metaTitle: z.string().trim().max(160).default(''),
  metaDescription: z.string().trim().max(320).default(''),
  focusKeyword: z.string().trim().max(120).default(''),
  canonicalUrl: z
    .string()
    .trim()
    .max(500)
    .default('')
    .refine(isSafeUrlOrPath, 'Canonical URL must use https://, http://, or a safe /path'),
  robots: z.enum(['index,follow', 'noindex,nofollow']).default('index,follow'),
  ogTitle: z.string().trim().max(160).default(''),
  ogDescription: z.string().trim().max(320).default(''),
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
        question: z.string().trim().min(2).max(300),
        answer: z.string().trim().min(2).max(2000),
      })
    )
    .max(25)
    .default([]),
  ctaEnabled: z.boolean().default(true),
  ctaHeading: z.string().trim().max(200).default(''),
  ctaDescription: z.string().trim().max(400).default(''),
  ctaButtonText: z.string().trim().max(60).default('Apply Now'),
  inlineFormEnabled: z.boolean().default(true),
  scheduledAt: z.string().nullable().optional(),
});

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(gzipMiddleware);
  app.use(express.json({ limit: '8mb' }));

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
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

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'online-manipal-cms' });
  });

  // Public Supabase Leads Proxy (uses SUPABASE_SERVICE_ROLE_KEY if configured, else publishable key)
  app.post('/api/leads', async (req, res) => {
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
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid enquiry data.' });
      return;
    }

    const d = parsed.data;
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
  });

  // --------------------------------------------------------------------------
  // AUTH ROUTES
  // --------------------------------------------------------------------------
  app.get('/api/auth/status', async (_req, res) => {
    const db = readDb();
    await hydrateSingleAdminFromSupabase(db);
    res.json({
      hasAdmin: db.admins.length > 0,
      universityName: db.settings.universityName,
    });
  });

  app.post('/api/auth/setup', async (req, res) => {
    const db = readDb();
    await hydrateSingleAdminFromSupabase(db);
    if (db.admins.length > 0) {
      res.status(403).json({
        error: 'Administrator setup is already completed and permanently locked to a single owner.',
      });
      return;
    }

    const schema = z.object({
      name: z.string().trim().min(2, 'Name is required').max(120),
      email: z.string().trim().email('Valid email required').max(160),
      password: z.string().min(8, 'Password must be at least 8 characters').max(128),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid setup input' });
      return;
    }

    const { hash, salt } = hashPassword(parsed.data.password);
    const recoveryCode = `OM-${crypto.randomBytes(4).toString('hex').toUpperCase()}-${crypto
      .randomBytes(3)
      .toString('hex')
      .toUpperCase()}`;

    const adminUser: AdminUserRecord = {
      id: `adm-${crypto.randomUUID()}`,
      name: sanitizePlainText(parsed.data.name, 120),
      email: parsed.data.email.toLowerCase(),
      role: 'super_admin',
      passwordHash: hash,
      passwordSalt: salt,
      recoveryHash: sha256(recoveryCode),
      createdAt: new Date().toISOString(),
    };

    db.admins.push(adminUser);
    writeDb(db);
    await syncSingleAdminToSupabase(adminUser);

    const token = createSessionForAdmin(adminUser.id);
    setSessionCookie(res, token, req);

    res.status(201).json({
      token,
      user: toPublicAdmin(adminUser),
      recoveryCode,
    });
  });

  app.post('/api/auth/login', async (req, res) => {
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

    const db = readDb();
    await hydrateSingleAdminFromSupabase(db);
    const user = db.admins.find((a) => a.email.toLowerCase() === parsed.data.email.toLowerCase());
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
  });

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

    const db = readDb();
    await hydrateSingleAdminFromSupabase(db);
    const user = db.admins.find((a) => a.email.toLowerCase() === parsed.data.email.toLowerCase());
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
    writeDb(db);
    await syncSingleAdminToSupabase(user);
    res.json({ ok: true });
  });

  // --------------------------------------------------------------------------
  // PUBLIC BLOG & SEO ROUTES
  // --------------------------------------------------------------------------
  app.get('/api/public/settings', (_req, res) => {
    const db = readDb();
    res.json({ settings: db.settings });
  });

  app.get('/api/public/categories', (_req, res) => {
    const db = readDb();
    promoteDueScheduledBlogs(db);
    const counts = new Map<string, number>();
    for (const b of db.blogs) {
      if (b.status === 'published') {
        counts.set(b.categoryId, (counts.get(b.categoryId) ?? 0) + 1);
      }
    }
    res.json({
      categories: db.categories.map((c) => ({
        ...c,
        publishedCount: counts.get(c.id) ?? 0,
      })),
    });
  });

  app.get('/api/public/blogs', (req, res) => {
    const db = readDb();
    promoteDueScheduledBlogs(db);

    const categorySlug = typeof req.query.category === 'string' ? req.query.category.trim().toLowerCase() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));

    let list = db.blogs
      .filter((b) => b.status === 'published')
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

    res.json({
      blogs: items,
      pagination: { page, limit, total, totalPages },
    });
  });

  app.get('/api/public/blogs/:slug', (req, res) => {
    const db = readDb();
    promoteDueScheduledBlogs(db);
    const slug = req.params.slug.trim().toLowerCase();
    const post = db.blogs.find((b) => b.slug.toLowerCase() === slug && b.status === 'published');
    if (!post) {
      res.status(404).json({ error: 'Article not found.' });
      return;
    }

    const related = db.blogs
      .filter((b) => b.status === 'published' && b.id !== post.id)
      .sort((a, b) => {
        const aSame = a.categoryId === post.categoryId ? 1 : 0;
        const bSame = b.categoryId === post.categoryId ? 1 : 0;
        return bSame - aSame;
      })
      .slice(0, 3);

    res.json({ blog: post, related });
  });

  app.get('/sitemap.xml', (req, res) => {
    const db = readDb();
    promoteDueScheduledBlogs(db);
    const origin = getBaseOrigin(req);
    const published = db.blogs.filter(
      (b) => b.status === 'published' && b.robots !== 'noindex,nofollow'
    );

    const urls: Array<{ loc: string; lastmod: string; priority: string; changefreq: string }> = [
      {
        loc: `${origin}/`,
        lastmod: new Date().toISOString().split('T')[0],
        priority: '1.0',
        changefreq: 'weekly',
      },
      {
        loc: `${origin}/blogs/`,
        lastmod: new Date().toISOString().split('T')[0],
        priority: '0.9',
        changefreq: 'daily',
      },
    ];

    const usedCategories = new Set(published.map((b) => b.categorySlug));
    for (const cat of db.categories) {
      if (usedCategories.has(cat.slug)) {
        urls.push({
          loc: `${origin}/blogs/category/${cat.slug}/`,
          lastmod: new Date().toISOString().split('T')[0],
          priority: '0.7',
          changefreq: 'weekly',
        });
      }
    }

    for (const course of COURSES) {
      urls.push({
        loc: `${origin}/courses/${course.id}`,
        lastmod: new Date().toISOString().split('T')[0],
        priority: '0.85',
        changefreq: 'weekly',
      });
    }

    for (const blog of published) {
      const lm = (blog.updatedAt || blog.publishedAt || blog.createdAt).split('T')[0];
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
    res.send(xml);
  });

  app.get('/robots.txt', (req, res) => {
    const origin = getBaseOrigin(req);
    const txt = [
      'User-agent: *',
      'Allow: /',
      'Allow: /courses/',
      'Allow: /blogs/',
      'Disallow: /admin/',
      'Disallow: /api/',
      '',
      `Sitemap: ${origin}/sitemap.xml`,
    ].join('\n');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send(txt);
  });

  // --------------------------------------------------------------------------
  // PROTECTED ADMIN CMS ROUTES (/api/admin/*)
  // --------------------------------------------------------------------------
  app.use('/api/admin', requireCsrfOnCookieMutations, requireAdmin);

  app.get('/api/admin/stats', async (_req, res) => {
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

    res.json({
      stats: {
        totalBlogs: db.blogs.length,
        publishedBlogs: db.blogs.filter((b) => b.status === 'published').length,
        draftBlogs: db.blogs.filter((b) => b.status === 'draft').length,
        pendingBlogs: db.blogs.filter((b) => b.status === 'pending_review').length,
        scheduledBlogs: db.blogs.filter((b) => b.status === 'scheduled').length,
        categoriesCount: db.categories.length,
        authorsCount: db.authors.length,
        mediaCount: db.media.length,
        leadsCount,
      },
    });
  });

  // Blogs CRUD
  app.get('/api/admin/blogs', (req, res) => {
    const db = readDb();
    promoteDueScheduledBlogs(db);
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId.trim() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';

    let list = [...db.blogs].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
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
  });

  app.get('/api/admin/blogs/:id', (req, res) => {
    const db = readDb();
    promoteDueScheduledBlogs(db);
    const blog = db.blogs.find((b) => b.id === req.params.id);
    if (!blog) {
      res.status(404).json({ error: 'Blog post not found.' });
      return;
    }
    res.json({ blog });
  });

  app.post('/api/admin/blogs', (req: AuthedRequest, res) => {
    const parsed = blogUpsertSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid blog data' });
      return;
    }

    const db = readDb();
    const data = parsed.data;
    const cleanSlug = slugify(data.slug || data.title);
    if (!cleanSlug || !isValidSlug(cleanSlug)) {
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
      id: `blog-${crypto.randomUUID()}`,
      websiteId: 'manipal',
      title: sanitizePlainText(data.title, 220),
      slug: cleanSlug,
      excerpt: sanitizePlainText(data.excerpt, 600),
      contentHtml: sanitizeServerHtml(data.contentHtml),
      status: effectiveStatus,
      categoryId: category.id,
      categoryName: category.name,
      categorySlug: category.slug,
      tags: data.tags.map((t) => sanitizePlainText(t, 50)).filter(Boolean),
      authorId: author.id,
      authorName: author.name,
      authorRole: author.role,
      authorBio: author.bio,
      featuredImage: data.featuredImage,
      featuredImageAlt: sanitizePlainText(data.featuredImageAlt, 300),
      featuredImageTitle: sanitizePlainText(data.featuredImageTitle, 200),
      metaTitle: sanitizePlainText(data.metaTitle || data.title, 160),
      metaDescription: sanitizePlainText(data.metaDescription || data.excerpt, 320),
      focusKeyword: sanitizePlainText(data.focusKeyword, 120),
      canonicalUrl: data.canonicalUrl,
      robots: effectiveStatus === 'published' ? data.robots : 'noindex,nofollow',
      ogTitle: sanitizePlainText(data.ogTitle || data.metaTitle || data.title, 160),
      ogDescription: sanitizePlainText(data.ogDescription || data.metaDescription || data.excerpt, 320),
      ogImage: data.ogImage || data.featuredImage || db.settings.defaultOgImage,
      faqs: data.faqs.map((f) => ({
        id: f.id,
        question: sanitizePlainText(f.question, 300),
        answer: sanitizePlainText(f.answer, 2000),
      })),
      ctaEnabled: data.ctaEnabled,
      ctaHeading: sanitizePlainText(data.ctaHeading || db.settings.defaultBlogCtaHeading, 200),
      ctaDescription: sanitizePlainText(
        data.ctaDescription || db.settings.defaultBlogCtaDescription,
        400
      ),
      ctaButtonText: sanitizePlainText(data.ctaButtonText || db.settings.defaultBlogCtaButton, 60),
      inlineFormEnabled: data.inlineFormEnabled,
      publishedAt: effectiveStatus === 'published' ? now : null,
      scheduledAt: effectiveStatus === 'scheduled' ? data.scheduledAt || null : null,
      createdAt: now,
      updatedAt: now,
    };

    db.blogs.unshift(newPost);
    writeDb(db);
    void syncBlogToSupabaseIfPermitted(newPost);

    res.status(201).json({ blog: newPost });
  });

  app.put('/api/admin/blogs/:id', (req: AuthedRequest, res) => {
    const parsed = blogUpsertSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid blog data' });
      return;
    }

    const db = readDb();
    const idx = db.blogs.findIndex((b) => b.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Blog post not found.' });
      return;
    }

    const existing = db.blogs[idx];
    const data = parsed.data;
    const cleanSlug = slugify(data.slug || data.title);
    if (!cleanSlug || !isValidSlug(cleanSlug)) {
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
      title: sanitizePlainText(data.title, 220),
      slug: cleanSlug,
      excerpt: sanitizePlainText(data.excerpt, 600),
      contentHtml: sanitizeServerHtml(data.contentHtml),
      status: effectiveStatus,
      categoryId: category.id,
      categoryName: category.name,
      categorySlug: category.slug,
      tags: data.tags.map((t) => sanitizePlainText(t, 50)).filter(Boolean),
      authorId: author.id,
      authorName: author.name,
      authorRole: author.role,
      authorBio: author.bio,
      featuredImage: data.featuredImage,
      featuredImageAlt: sanitizePlainText(data.featuredImageAlt, 300),
      featuredImageTitle: sanitizePlainText(data.featuredImageTitle, 200),
      metaTitle: sanitizePlainText(data.metaTitle || data.title, 160),
      metaDescription: sanitizePlainText(data.metaDescription || data.excerpt, 320),
      focusKeyword: sanitizePlainText(data.focusKeyword, 120),
      canonicalUrl: data.canonicalUrl,
      robots: effectiveStatus === 'published' ? data.robots : 'noindex,nofollow',
      ogTitle: sanitizePlainText(data.ogTitle || data.metaTitle || data.title, 160),
      ogDescription: sanitizePlainText(data.ogDescription || data.metaDescription || data.excerpt, 320),
      ogImage: data.ogImage || data.featuredImage || db.settings.defaultOgImage,
      faqs: data.faqs.map((f) => ({
        id: f.id,
        question: sanitizePlainText(f.question, 300),
        answer: sanitizePlainText(f.answer, 2000),
      })),
      ctaEnabled: data.ctaEnabled,
      ctaHeading: sanitizePlainText(data.ctaHeading || db.settings.defaultBlogCtaHeading, 200),
      ctaDescription: sanitizePlainText(
        data.ctaDescription || db.settings.defaultBlogCtaDescription,
        400
      ),
      ctaButtonText: sanitizePlainText(data.ctaButtonText || db.settings.defaultBlogCtaButton, 60),
      inlineFormEnabled: data.inlineFormEnabled,
      publishedAt:
        effectiveStatus === 'published' ? existing.publishedAt || now : existing.publishedAt,
      scheduledAt: effectiveStatus === 'scheduled' ? data.scheduledAt || null : null,
      updatedAt: now,
    };

    db.blogs[idx] = updated;
    writeDb(db);
    void syncBlogToSupabaseIfPermitted(updated);

    res.json({ blog: updated });
  });

  app.patch(
    '/api/admin/blogs/:id/status',
    requireRoles('super_admin', 'editor'),
    (req, res) => {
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
      const post = db.blogs.find((b) => b.id === req.params.id);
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
      void syncBlogToSupabaseIfPermitted(post);
      res.json({ blog: post });
    }
  );

  app.post('/api/admin/blogs/:id/duplicate', (req, res) => {
    const db = readDb();
    const src = db.blogs.find((b) => b.id === req.params.id);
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
      id: `blog-${crypto.randomUUID()}`,
      title: `${src.title} (Copy)`,
      slug: copySlug,
      status: 'draft',
      robots: 'noindex,nofollow',
      publishedAt: null,
      scheduledAt: null,
      createdAt: now,
      updatedAt: now,
    };
    db.blogs.unshift(dup);
    writeDb(db);
    res.status(201).json({ blog: dup });
  });

  app.delete('/api/admin/blogs/:id', requireRoles('super_admin', 'editor'), (req, res) => {
    const db = readDb();
    const before = db.blogs.length;
    db.blogs = db.blogs.filter((b) => b.id !== req.params.id);
    if (db.blogs.length === before) {
      res.status(404).json({ error: 'Blog post not found.' });
      return;
    }
    writeDb(db);
    res.json({ ok: true });
  });

  // Categories CRUD
  app.get('/api/admin/categories', (_req, res) => {
    const db = readDb();
    res.json({ categories: db.categories });
  });

  app.post('/api/admin/categories', requireRoles('super_admin', 'editor'), (req, res) => {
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
    writeDb(db);
    res.status(201).json({ category: cat });
  });

  app.put('/api/admin/categories/:id', requireRoles('super_admin', 'editor'), (req, res) => {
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
    for (const b of db.blogs) {
      if (b.categoryId === cat.id) {
        b.categoryName = cat.name;
        b.categorySlug = cat.slug;
      }
    }
    writeDb(db);
    res.json({ category: cat });
  });

  app.delete('/api/admin/categories/:id', requireRoles('super_admin', 'editor'), (req, res) => {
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
    for (const b of db.blogs) {
      if (b.categoryId === req.params.id) {
        b.categoryId = fallback.id;
        b.categoryName = fallback.name;
        b.categorySlug = fallback.slug;
      }
    }
    writeDb(db);
    res.json({ ok: true });
  });

  // Authors CRUD
  app.get('/api/admin/authors', (_req, res) => {
    const db = readDb();
    res.json({ authors: db.authors });
  });

  app.post('/api/admin/authors', requireRoles('super_admin', 'editor'), (req, res) => {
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
    writeDb(db);
    res.status(201).json({ author });
  });

  app.put('/api/admin/authors/:id', requireRoles('super_admin', 'editor'), (req, res) => {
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
    for (const b of db.blogs) {
      if (b.authorId === author.id) {
        b.authorName = author.name;
        b.authorRole = author.role;
        b.authorBio = author.bio;
      }
    }
    writeDb(db);
    res.json({ author });
  });

  app.delete('/api/admin/authors/:id', requireRoles('super_admin', 'editor'), (req, res) => {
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
    for (const b of db.blogs) {
      if (b.authorId === req.params.id) {
        b.authorId = fallback.id;
        b.authorName = fallback.name;
        b.authorRole = fallback.role;
        b.authorBio = fallback.bio;
      }
    }
    writeDb(db);
    res.json({ ok: true });
  });

  // Media Library
  app.get('/api/admin/media', (_req, res) => {
    const db = readDb();
    res.json({ media: db.media });
  });

  app.post('/api/admin/media', (req, res) => {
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

    const baseName = slugify(parsed.data.filename.replace(/\.[^.]+$/, '')) || 'image';
    const finalName = `${baseName}-${crypto.randomBytes(4).toString('hex')}${ext}`;
    const destPath = path.resolve(UPLOAD_ROOT, finalName);
    if (!destPath.startsWith(UPLOAD_ROOT + path.sep)) {
      res.status(400).json({ error: 'Invalid file path.' });
      return;
    }

    fs.writeFileSync(destPath, buffer);
    const db = readDb();
    const asset = {
      id: `media-${crypto.randomUUID().slice(0, 8)}`,
      filename: finalName,
      url: `/uploads/media/${finalName}`,
      alt: sanitizePlainText(parsed.data.alt || baseName.replace(/-/g, ' '), 300),
      title: sanitizePlainText(parsed.data.title || baseName.replace(/-/g, ' '), 200),
      mimeType,
      sizeBytes: buffer.byteLength,
      createdAt: new Date().toISOString(),
    };
    db.media.unshift(asset);
    writeDb(db);
    res.status(201).json({ asset });
  });

  app.delete('/api/admin/media/:id', requireRoles('super_admin', 'editor'), (req, res) => {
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
    }
    db.media = db.media.filter((m) => m.id !== req.params.id);
    writeDb(db);
    res.json({ ok: true });
  });

  // Settings
  app.get('/api/admin/settings', (_req, res) => {
    const db = readDb();
    res.json({ settings: db.settings });
  });

  app.put('/api/admin/settings', requireRoles('super_admin', 'editor'), (req, res) => {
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
    writeDb(db);
    res.json({ settings: db.settings });
  });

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

  // Centralized Supabase Leads Diagnostics & Management
  app.get('/api/admin/supabase-status', async (_req, res) => {
    const supa = getServerSupabaseClient();
    const hasServiceRole = Boolean(SUPABASE_SERVICE_ROLE_KEY);
    let leadsReadable = false;
    let extendedColumnsPresent = false;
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
    } catch (err) {
      diagnosticMessage = err instanceof Error ? err.message : 'Connection failed';
    }

    res.json({
      supabaseUrl: SUPABASE_URL,
      hasServiceRole,
      leadsReadable,
      extendedColumnsPresent,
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

  app.patch('/api/admin/leads/:id', async (req, res) => {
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
          'Unable to update lead status. Ensure SUPABASE_SERVICE_ROLE_KEY is configured and migration SQL has been executed.',
      });
      return;
    }
    res.json({ ok: true });
  });

  app.get('/api/admin/leads/export', async (_req, res) => {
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
  });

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
        const indexPath = path.resolve(process.cwd(), 'index.html');
        const rawHtml = fs.readFileSync(indexPath, 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const seoHtml = injectRouteSeoHtml(transformed, req);
        res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').setHeader('Cache-Control', 'no-cache').send(seoHtml);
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
    app.get('*', (req, res) => {
      if (!cachedDistIndexHtml) {
        res.status(404).send('Production build not found.');
        return;
      }
      const seoHtml = injectRouteSeoHtml(cachedDistIndexHtml, req);
      res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').setHeader('Cache-Control', 'no-cache').send(seoHtml);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Online Manipal CMS & Web Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
