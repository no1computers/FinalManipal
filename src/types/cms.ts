export type BlogStatus = 'draft' | 'pending_review' | 'published' | 'scheduled';
export type AdminRole = 'super_admin' | 'editor' | 'author';
export type LeadSourceType = 'website' | 'blog' | 'landing_page' | 'admission_page';
export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'enrolled' | 'archived';

export interface FaqEntry {
  id: string;
  question: string;
  answer: string;
}

export interface TocItem {
  id: string;
  text: string;
  level: 2 | 3 | 4;
}

export interface BlogPost {
  id: string;
  websiteId: string;
  title: string;
  slug: string;
  excerpt: string;
  contentHtml: string;
  status: BlogStatus;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  tags: string[];
  authorId: string;
  authorName: string;
  authorRole: string;
  authorBio: string;
  featuredImage: string;
  featuredImageAlt: string;
  featuredImageTitle: string;
  metaTitle: string;
  metaDescription: string;
  focusKeyword: string;
  canonicalUrl: string;
  robots: 'index,follow' | 'noindex,nofollow';
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  faqs: FaqEntry[];
  ctaEnabled: boolean;
  ctaHeading: string;
  ctaDescription: string;
  ctaButtonText: string;
  inlineFormEnabled: boolean;
  publishedAt: string | null;
  scheduledAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BlogCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  createdAt: string;
}

export interface BlogAuthor {
  id: string;
  name: string;
  role: string;
  bio: string;
  avatarUrl: string;
  email: string;
  createdAt: string;
}

export interface MediaAsset {
  id: string;
  filename: string;
  url: string;
  dataUrl?: string;
  alt: string;
  title: string;
  mimeType: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  createdAt: string;
}

export interface CmsSettings {
  websiteId: string;
  universityName: string;
  universitySlug: string;
  siteTagline: string;
  defaultCanonicalBase: string;
  defaultOgImage: string;
  defaultAuthorId: string;
  counsellorPhone: string;
  counsellorEmail: string;
  defaultBlogCtaHeading: string;
  defaultBlogCtaDescription: string;
  defaultBlogCtaButton: string;
  updatedAt: string;
}

export interface AdminUserPublic {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  createdAt: string;
}

export interface LeadRecord {
  id?: string | number;
  ref_id?: string | null;
  name: string;
  email: string;
  phone: string;
  course: string;
  website_source?: string | null;
  message?: string | null;
  university_name?: string | null;
  university_slug?: string | null;
  source_type?: LeadSourceType | string | null;
  source_page?: string | null;
  source_url?: string | null;
  source_blog_title?: string | null;
  source_blog_slug?: string | null;
  form_name?: string | null;
  status?: LeadStatus | string | null;
  created_at?: string;
}

export interface SeoCheckItem {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
  points: number;
  maxPoints: number;
}

export interface SeoAnalysis {
  score: number;
  wordCount: number;
  readingTimeMinutes: number;
  checks: SeoCheckItem[];
}
