import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AdminRole,
  AdminUserPublic,
  BlogAuthor,
  BlogCategory,
  BlogPost,
  CmsSettings,
  MediaAsset,
} from '../src/types/cms.ts';
import { RECOVERED_SEED_BLOGS } from './seedBlogs.ts';

export interface AdminUserRecord extends AdminUserPublic {
  passwordHash: string;
  passwordSalt: string;
  recoveryHash: string;
}

export interface SessionRecord {
  tokenHash: string;
  adminId: string;
  expiresAt: string;
  createdAt: string;
}

export interface CmsDatabase {
  admins: AdminUserRecord[];
  sessions: SessionRecord[];
  categories: BlogCategory[];
  authors: BlogAuthor[];
  media: MediaAsset[];
  blogs: BlogPost[];
  settings: CmsSettings;
  deletedBlogIds: string[];
  deletedBlogSlugs: string[];
  deletedMediaIds: string[];
  seedInitialized: boolean;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'cms-store.json');

export const LOCKED_OWNER_EMAIL = (
  process.env.ADMIN_EMAIL?.trim().toLowerCase() || 'vidyasagarchaurasiya38@gmail.com'
);
const DEFAULT_OWNER_ID = 'adm-owner-vidyasagar';
const DEFAULT_OWNER_NAME = 'Vidyasagar Chaurasiya';
export const OWNER_CREDENTIALS_EPOCH = '2026-12-07T16:15:00.000Z';
const DEFAULT_OWNER_PASSWORD_SALT = '4db69f62afe8294dd594018500f38031';
const DEFAULT_OWNER_PASSWORD_HASH =
  '9ddbb06a1eab932ee7cf80199d5c1208610e95bda5f239f98dc3ddff975a3c834589da445540537151a3c4f99de62dc54221d51cb697f91705bd6b0d0dd22660';
const DEFAULT_OWNER_RECOVERY_HASH =
  '9c59a78c7a2c074c5d51a4104730a2f350da218d83d0a7d88171b5365f19b708';

function nowIso(): string {
  return new Date().toISOString();
}

export function getEnvAdminPassword(): string {
  const raw = (process.env.ADMIN_PASSWORD || '').trim();
  if (!raw || raw === '""' || raw === "''" || raw === 'MY_ADMIN_PASSWORD') {
    return '';
  }
  return raw;
}

export function buildLockedOwnerAdmin(): AdminUserRecord {
  const envPass = getEnvAdminPassword();
  const creds = envPass
    ? hashPassword(envPass)
    : { salt: DEFAULT_OWNER_PASSWORD_SALT, hash: DEFAULT_OWNER_PASSWORD_HASH };
  return {
    id: DEFAULT_OWNER_ID,
    name: DEFAULT_OWNER_NAME,
    email: LOCKED_OWNER_EMAIL,
    role: 'super_admin',
    passwordHash: creds.hash,
    passwordSalt: creds.salt,
    recoveryHash: DEFAULT_OWNER_RECOVERY_HASH,
    createdAt: OWNER_CREDENTIALS_EPOCH,
  };
}

export function ensureLockedOwnerAdmin(db: CmsDatabase): boolean {
  const existingOwner = db.admins.find(
    (a) => a.email.trim().toLowerCase() === LOCKED_OWNER_EMAIL
  );
  let changed = false;
  const epochMs = Date.parse(OWNER_CREDENTIALS_EPOCH);

  if (!existingOwner) {
    db.admins = [buildLockedOwnerAdmin()];
    db.sessions = [];
    changed = true;
  } else {
    if (db.admins.length !== 1) {
      db.admins = [existingOwner];
      changed = true;
    }
    if (existingOwner.email !== LOCKED_OWNER_EMAIL) {
      existingOwner.email = LOCKED_OWNER_EMAIL;
      changed = true;
    }
    if (existingOwner.role !== 'super_admin') {
      existingOwner.role = 'super_admin';
      changed = true;
    }
    const existingMs = Date.parse(existingOwner.createdAt || '');
    if (Number.isNaN(existingMs) || existingMs < epochMs) {
      const fresh = buildLockedOwnerAdmin();
      existingOwner.passwordHash = fresh.passwordHash;
      existingOwner.passwordSalt = fresh.passwordSalt;
      existingOwner.recoveryHash = fresh.recoveryHash;
      existingOwner.createdAt = fresh.createdAt;
      changed = true;
    }
    const envPass = getEnvAdminPassword();
    if (
      envPass &&
      !verifyPassword(envPass, existingOwner.passwordSalt, existingOwner.passwordHash)
    ) {
      const next = hashPassword(envPass);
      existingOwner.passwordHash = next.hash;
      existingOwner.passwordSalt = next.salt;
      changed = true;
    }
    const filteredSessions = db.sessions.filter((s) => s.adminId === existingOwner.id);
    if (filteredSessions.length !== db.sessions.length) {
      db.sessions = filteredSessions;
      changed = true;
    }
  }

  if (changed) {
    writeDb(db);
  }
  return changed;
}

export function createInitialSeed(): CmsDatabase {
  const created = '2026-11-24T09:00:00.000Z';

  const categories: BlogCategory[] = [
    {
      id: 'cat-career-guidance',
      name: 'Career Guidance',
      slug: 'career-guidance',
      description: 'Career transitions, industry roadmaps, interview prep, and growth advice.',
      createdAt: created,
    },
    {
      id: 'cat-education-news',
      name: 'Education News',
      slug: 'education-news',
      description: 'Latest UGC-DEB regulations, online higher education updates, and policy news.',
      createdAt: created,
    },
    {
      id: 'cat-online-bba',
      name: 'Online BBA',
      slug: 'online-bba',
      description: 'Online BBA curriculum, specializations, fees, and undergraduate career paths.',
      createdAt: created,
    },
    {
      id: 'cat-online-bca',
      name: 'Online BCA',
      slug: 'online-bca',
      description: 'Online BCA programming, cloud foundations, and IT career guides.',
      createdAt: created,
    },
    {
      id: 'cat-online-mba',
      name: 'Online MBA',
      slug: 'online-mba',
      description: 'Online MBA admissions, specializations, ROI, and leadership roles.',
      createdAt: created,
    },
    {
      id: 'cat-online-mca',
      name: 'Online MCA',
      slug: 'online-mca',
      description: 'Online MCA software engineering, AI/ML electives, and tech placements.',
      createdAt: created,
    },
    {
      id: 'cat-university-news',
      name: 'University News',
      slug: 'university-news',
      description: 'MAHE, Manipal University Jaipur, and Sikkim Manipal University announcements.',
      createdAt: created,
    },
    {
      id: 'cat-mba-career',
      name: 'MBA & Management',
      slug: 'mba-management',
      description: 'Executive MBA guides, leadership transitions, AI in management, and career ROI.',
      createdAt: created,
    },
    {
      id: 'cat-tech-ai',
      name: 'Technology & AI',
      slug: 'technology-ai',
      description: 'Online MCA, Data Science, Prompt Engineering, Cloud Computing, and Cybersecurity.',
      createdAt: created,
    },
    {
      id: 'cat-rankings',
      name: 'University Rankings & Admissions',
      slug: 'university-rankings-admissions',
      description: 'NIRF rankings, NAAC grades, UGC-DEB recognition, scholarships, and admission tips.',
      createdAt: created,
    },
    {
      id: 'cat-marketing',
      name: 'Marketing & Analytics',
      slug: 'marketing-analytics',
      description: 'Attribution modeling, growth analytics, brand architecture, and digital strategy.',
      createdAt: created,
    },
  ];

  const authors: BlogAuthor[] = [
    {
      id: 'auth-rohan',
      name: 'Dr. Rohan Kulkarni',
      role: 'Academic Advisor · Management & AI Systems',
      bio: 'Advises Online Manipal postgraduate cohorts on executive decision frameworks, generative AI workflows, and corporate strategy.',
      avatarUrl: '/src/assets/images/placement_graduate_male_1795718038293.jpg',
      email: 'editorial@onlinemanipal.edu',
      createdAt: created,
    },
    {
      id: 'auth-ananya',
      name: 'Ananya Chatterjee',
      role: 'Senior Career Strategist',
      bio: 'Mentors mid-career professionals transitioning from individual contributor sales and engineering roles into P&L management.',
      avatarUrl: '/src/assets/images/counsellor_online_manipal_1795792772232.jpg',
      email: 'careers@onlinemanipal.edu',
      createdAt: created,
    },
    {
      id: 'auth-editorial',
      name: 'Online Manipal Editorial Desk',
      role: 'Admissions & Accreditation Research Team',
      bio: 'Publishes verified guidance on UGC-entitled online degrees across MAHE, Manipal University Jaipur (MUJ), and Sikkim Manipal University (SMU).',
      avatarUrl: '/src/assets/images/campus_manipal_modern_1795718035391.jpg',
      email: 'admissions@onlinemanipal.edu',
      createdAt: created,
    },
  ];

  const media: MediaAsset[] = [
    {
      id: 'media-18f5747d',
      filename: 'marketing-analytics-guide-attribution-retention-roi-932737fc.png',
      url: 'https://alczjjbvtiepelkttarr.supabase.co/storage/v1/object/public/blog-images/manipal/marketing-analytics-guide-attribution-retention-roi-932737fc.png',
      alt: 'Analyst working on marketing attribution metrics and data visualizations',
      title: 'Marketing Analytics Attribution Guide',
      mimeType: 'image/png',
      sizeBytes: 1947171,
      createdAt: '2026-12-17T02:59:10.889Z',
    },
    {
      id: 'media-63252e17',
      filename: 'nirf-rankings-explained-indias-university-guide-08bfaf87.png',
      url: 'https://alczjjbvtiepelkttarr.supabase.co/storage/v1/object/public/blog-images/manipal/nirf-rankings-explained-indias-university-guide-08bfaf87.png',
      alt: 'Top-ranked Manipal Academy of Higher Education university campus buildings',
      title: 'NIRF Ranked Manipal University Campus',
      mimeType: 'image/png',
      sizeBytes: 2034071,
      createdAt: '2026-12-17T02:25:39.186Z',
    },
    {
      id: 'media-85cd02d7',
      filename: 'mba-pathway-to-management-roles-ae616465.png',
      url: 'https://alczjjbvtiepelkttarr.supabase.co/storage/v1/object/public/blog-images/manipal/mba-pathway-to-management-roles-ae616465.png',
      alt: 'Sales and business management executive presenting revenue strategy after MBA',
      title: 'MBA for Sales Executives Career Path',
      mimeType: 'image/png',
      sizeBytes: 2091456,
      createdAt: '2026-12-17T02:11:13.186Z',
    },
    {
      id: 'media-c9ee568f',
      filename: 'prompt-engineering-for-mba-success-930c2639.png',
      url: 'https://alczjjbvtiepelkttarr.supabase.co/storage/v1/object/public/blog-images/manipal/prompt-engineering-for-mba-success-930c2639.png',
      alt: 'MBA student applying prompt engineering workflows for business strategy on a laptop',
      title: 'Prompt Engineering for MBA Students',
      mimeType: 'image/png',
      sizeBytes: 1986801,
      createdAt: '2026-12-17T00:54:31.978Z',
    },
    {
      id: 'media-ugc-approval-guide',
      filename: 'Online_Manipal_UGC_Approval_Guide_d749a9dc.png',
      url: 'https://alczjjbvtiepelkttarr.supabase.co/storage/v1/object/public/blog-images/manipal/Online_Manipal_UGC_Approval_Guide_d749a9dc.png',
      alt: 'Is Online Manipal University UGC Approved and Valid (2027 Guide) - UGC-DEB Entitlement',
      title: 'Is Online Manipal University UGC Approved & Valid? (2027 Guide)',
      mimeType: 'image/png',
      sizeBytes: 2047145,
      width: 1672,
      height: 941,
      createdAt: '2026-12-05T18:00:00.000Z',
    },
    {
      id: 'media-blog-prompt',
      filename: 'blog_prompt_engineering.jpg',
      url: '/src/assets/images/blog_prompt_engineering_1795718036827.jpg',
      alt: 'MBA student practicing AI prompt engineering on laptop',
      title: 'Prompt Engineering for MBA Students',
      mimeType: 'image/jpeg',
      sizeBytes: 185000,
      width: 1200,
      height: 628,
      createdAt: created,
    },
    {
      id: 'media-mba-presentation',
      filename: 'course_mba_presentation.jpg',
      url: '/src/assets/images/course_mba_presentation_1795718034240.jpg',
      alt: 'Online MBA faculty and corporate leadership presentation',
      title: 'Online MBA Corporate Leadership',
      mimeType: 'image/jpeg',
      sizeBytes: 192000,
      width: 1200,
      height: 628,
      createdAt: created,
    },
    {
      id: 'media-campus-mahe',
      filename: 'campus_manipal_modern.jpg',
      url: '/src/assets/images/campus_manipal_modern_1795718035391.jpg',
      alt: 'Manipal Academy of Higher Education modern university campus',
      title: 'MAHE Campus Aerial View',
      mimeType: 'image/jpeg',
      sizeBytes: 210000,
      width: 1200,
      height: 628,
      createdAt: created,
    },
    {
      id: 'media-mca-coding',
      filename: 'course_mca_coding.jpg',
      url: '/src/assets/images/course_mca_coding_1795718034139.jpg',
      alt: 'Software engineer analyzing marketing analytics and Python dashboards',
      title: 'MCA & Analytics Lab',
      mimeType: 'image/jpeg',
      sizeBytes: 178000,
      width: 1200,
      height: 628,
      createdAt: created,
    },
    {
      id: 'media-campus-muj',
      filename: 'campus_jaipur_dome.jpg',
      url: '/src/assets/images/campus_jaipur_dome_1795718037800.jpg',
      alt: 'Manipal University Jaipur iconic dome architecture',
      title: 'Manipal University Jaipur Campus',
      mimeType: 'image/jpeg',
      sizeBytes: 204000,
      width: 1200,
      height: 628,
      createdAt: created,
    },
  ];

  const blogs: BlogPost[] = RECOVERED_SEED_BLOGS.map((b) => ({
    ...b,
    tags: [...b.tags],
    faqs: b.faqs.map((f) => ({ ...f })),
  }));

  const settings: CmsSettings = {
    websiteId: 'manipal',
    universityName: 'Online Manipal',
    universitySlug: 'online-manipal',
    siteTagline: 'UGC-Entitled Online Degrees from MAHE, Manipal University Jaipur & Sikkim Manipal University',
    defaultCanonicalBase: 'https://manipaladmission.online',
    defaultOgImage: '/src/assets/images/campus_manipal_modern_1795718035391.jpg',
    defaultAuthorId: 'auth-editorial',
    counsellorPhone: '+91 63886 03391',
    counsellorEmail: 'khushbooshingh50@gmail.com',
    defaultBlogCtaHeading: 'Take the Next Step with Online Manipal',
    defaultBlogCtaDescription:
      'Get personalized counselling on UGC-entitled MBA, MCA, MSc, BBA, BCA & BCom degrees, scholarships up to 30%, and zero-cost EMI.',
    defaultBlogCtaButton: 'Apply Now',
    updatedAt: created,
  };

  return {
    admins: [buildLockedOwnerAdmin()],
    sessions: [],
    categories,
    authors,
    media,
    blogs,
    settings,
    deletedBlogIds: [],
    deletedBlogSlugs: [],
    deletedMediaIds: [],
    seedInitialized: false,
  };
}

let cachedDb: CmsDatabase | null = null;

function sanitizeTombstoneList(list: unknown, lower = false): string[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    if (typeof item !== 'string') continue;
    const val = lower ? item.trim().toLowerCase() : item.trim();
    if (!val || seen.has(val)) continue;
    seen.add(val);
    out.push(val);
  }
  return out.slice(-500);
}

export function readDb(): CmsDatabase {
  if (cachedDb) {
    ensureLockedOwnerAdmin(cachedDb);
    return cachedDb;
  }
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(STORE_PATH)) {
    const initial = createInitialSeed();
    writeDb(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<CmsDatabase>;
    const seed = createInitialSeed();
    const deletedBlogIds = sanitizeTombstoneList(parsed.deletedBlogIds);
    const deletedBlogSlugs = sanitizeTombstoneList(parsed.deletedBlogSlugs, true);
    const deletedMediaIds = sanitizeTombstoneList(parsed.deletedMediaIds);
    const deletedIdSet = new Set(deletedBlogIds);
    const deletedSlugSet = new Set(deletedBlogSlugs);
    const deletedMediaSet = new Set(deletedMediaIds);

    const rawBlogs = Array.isArray(parsed.blogs) ? parsed.blogs : seed.blogs;
    const rawMedia = Array.isArray(parsed.media) ? parsed.media : seed.media;

    const safeDb: CmsDatabase = {
      admins: Array.isArray(parsed.admins) ? parsed.admins : seed.admins,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      categories:
        Array.isArray(parsed.categories) && parsed.categories.length > 0
          ? parsed.categories
          : seed.categories,
      authors:
        Array.isArray(parsed.authors) && parsed.authors.length > 0 ? parsed.authors : seed.authors,
      media: rawMedia.filter((m) => !deletedMediaSet.has(m.id)),
      blogs: rawBlogs.filter(
        (b) => !deletedIdSet.has(b.id) && !deletedSlugSet.has(String(b.slug || '').toLowerCase())
      ),
      settings:
        parsed.settings && typeof parsed.settings === 'object'
          ? { ...seed.settings, ...parsed.settings }
          : seed.settings,
      deletedBlogIds,
      deletedBlogSlugs,
      deletedMediaIds,
      seedInitialized: Boolean(parsed.seedInitialized),
    };
    cachedDb = safeDb;
    ensureLockedOwnerAdmin(safeDb);
    return safeDb;
  } catch (err) {
    console.warn('CMS store JSON unreadable; reinitializing safe baseline:', err);
    const fallback = createInitialSeed();
    writeDb(fallback);
    return fallback;
  }
}

export function writeDb(db: CmsDatabase): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpPath = `${STORE_PATH}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
  cachedDb = db;
}

export function promoteDueScheduledBlogs(db: CmsDatabase): boolean {
  const now = Date.now();
  let changed = false;
  for (const blog of db.blogs) {
    if (blog.status === 'scheduled' && blog.scheduledAt) {
      const schedMs = new Date(blog.scheduledAt).getTime();
      if (!Number.isNaN(schedMs) && schedMs <= now) {
        blog.status = 'published';
        blog.publishedAt = blog.scheduledAt;
        blog.robots = 'index,follow';
        blog.updatedAt = nowIso();
        changed = true;
      }
    }
  }
  if (changed) {
    writeDb(db);
  }
  return changed;
}

export function hashPassword(password: string, saltHex?: string): { hash: string; salt: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

export function verifyPassword(password: string, salt: string, expectedHashHex: string): boolean {
  const { hash } = hashPassword(password, salt);
  const bufA = Buffer.from(hash, 'hex');
  const bufB = Buffer.from(expectedHashHex, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function toPublicAdmin(user: AdminUserRecord): AdminUserPublic {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as AdminRole,
    createdAt: user.createdAt,
  };
}
