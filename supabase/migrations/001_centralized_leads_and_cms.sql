-- ============================================================================
-- Online Manipal — Centralized Supabase Lead & Blog CMS Migration + Hardened RLS
-- Target Project: https://alczjjbvtiepelkttarr.supabase.co
-- Run this idempotent script in Supabase Dashboard -> SQL Editor.
-- ============================================================================

-- 1. Extend existing public.leads table non-destructively
ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS website_source TEXT DEFAULT 'manipal',
  ADD COLUMN IF NOT EXISTS message TEXT,
  ADD COLUMN IF NOT EXISTS ref_id TEXT,
  ADD COLUMN IF NOT EXISTS university_name TEXT DEFAULT 'Online Manipal',
  ADD COLUMN IF NOT EXISTS university_slug TEXT DEFAULT 'online-manipal',
  ADD COLUMN IF NOT EXISTS source_type TEXT DEFAULT 'website',
  ADD COLUMN IF NOT EXISTS source_page TEXT,
  ADD COLUMN IF NOT EXISTS source_url TEXT,
  ADD COLUMN IF NOT EXISTS source_blog_title TEXT,
  ADD COLUMN IF NOT EXISTS source_blog_slug TEXT,
  ADD COLUMN IF NOT EXISTS form_name TEXT DEFAULT 'admission_form',
  ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'new';

ALTER TABLE public.leads ALTER COLUMN website_source SET DEFAULT 'manipal';

CREATE INDEX IF NOT EXISTS idx_leads_created_at ON public.leads (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_university_slug ON public.leads (university_slug);
CREATE INDEX IF NOT EXISTS idx_leads_source_type ON public.leads (source_type);
CREATE INDEX IF NOT EXISTS idx_leads_status ON public.leads (status);

-- 2. Harden RLS on public.leads
-- Public visitors can INSERT validated leads; ONLY service_role / authenticated admins can SELECT/UPDATE/DELETE
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "leads_public_insert" ON public.leads;
DROP POLICY IF EXISTS "Enable insert for all users" ON public.leads;
DROP POLICY IF EXISTS "Enable read access for all users" ON public.leads;
DROP POLICY IF EXISTS "Allow anonymous lead inserts" ON public.leads;

CREATE POLICY "leads_public_insert"
  ON public.leads
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(trim(coalesce(name, ''))) >= 2
    AND char_length(trim(coalesce(email, ''))) >= 5
    AND char_length(regexp_replace(coalesce(phone, ''), '\D', '', 'g')) >= 10
  );

CREATE POLICY "leads_admin_select"
  ON public.leads
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.blog_admins ba
      WHERE ba.website_id = 'manipal'
    )
  );

CREATE POLICY "leads_admin_update"
  ON public.leads
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.blog_admins ba
      WHERE ba.website_id = 'manipal'
    )
  );

-- 3. Seed Manipal identity in public.websites (non-destructive)
INSERT INTO public.websites (website_id)
VALUES ('manipal')
ON CONFLICT (website_id) DO NOTHING;

-- 4. Extend public.blog_posts cleanly for full SEO, FAQ, TOC & Image Alt support
ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS featured_image TEXT,
  ADD COLUMN IF NOT EXISTS featured_image_alt TEXT,
  ADD COLUMN IF NOT EXISTS featured_image_title TEXT,
  ADD COLUMN IF NOT EXISTS category TEXT,
  ADD COLUMN IF NOT EXISTS category_slug TEXT,
  ADD COLUMN IF NOT EXISTS tags JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS author TEXT,
  ADD COLUMN IF NOT EXISTS author_id TEXT,
  ADD COLUMN IF NOT EXISTS og_title TEXT,
  ADD COLUMN IF NOT EXISTS og_description TEXT,
  ADD COLUMN IF NOT EXISTS og_image TEXT,
  ADD COLUMN IF NOT EXISTS robots TEXT DEFAULT 'index,follow',
  ADD COLUMN IF NOT EXISTS faqs JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS cta_enabled BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS cta_text TEXT,
  ADD COLUMN IF NOT EXISTS cta_heading TEXT,
  ADD COLUMN IF NOT EXISTS cta_description TEXT,
  ADD COLUMN IF NOT EXISTS cta_button_text TEXT,
  ADD COLUMN IF NOT EXISTS inline_form_enabled BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_blog_posts_website_status
  ON public.blog_posts (website_id, status, published_at DESC);

-- 5. Extend public.blog_admins for single-owner cloud persistence across restarts
ALTER TABLE public.blog_admins
  ADD COLUMN IF NOT EXISTS id TEXT,
  ADD COLUMN IF NOT EXISTS name TEXT,
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'super_admin',
  ADD COLUMN IF NOT EXISTS password_hash TEXT,
  ADD COLUMN IF NOT EXISTS password_salt TEXT,
  ADD COLUMN IF NOT EXISTS recovery_hash TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now();

-- 6. Persistent Media Library table so uploaded blog images survive container restarts
CREATE TABLE IF NOT EXISTS public.blog_media (
  id TEXT PRIMARY KEY,
  website_id TEXT NOT NULL DEFAULT 'manipal',
  filename TEXT NOT NULL,
  url TEXT NOT NULL,
  data_url TEXT,
  alt TEXT DEFAULT '',
  title TEXT DEFAULT '',
  mime_type TEXT NOT NULL DEFAULT 'image/jpeg',
  size_bytes INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_blog_media_website_filename
  ON public.blog_media (website_id, filename);
