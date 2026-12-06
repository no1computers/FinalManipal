import React, { useEffect, useState } from 'react';
import { CheckCircle2, Copy, Database, KeyRound, Save } from 'lucide-react';
import { adminCmsApi, authApi } from '../../services/cmsApi';
import type { AdminUserPublic, CmsSettings } from '../../types/cms';

const MIGRATION_SQL_PREVIEW = `-- Run in Supabase SQL Editor (https://alczjjbvtiepelkttarr.supabase.co)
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

ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "leads_public_insert" ON public.leads;
DROP POLICY IF EXISTS "Enable insert for all users" ON public.leads;
DROP POLICY IF EXISTS "Allow anonymous lead inserts" ON public.leads;

CREATE POLICY "leads_public_insert"
  ON public.leads FOR INSERT TO anon, authenticated
  WITH CHECK (
    char_length(trim(coalesce(name, ''))) >= 2
    AND char_length(trim(coalesce(email, ''))) >= 5
    AND char_length(regexp_replace(coalesce(phone, ''), '\\D', '', 'g')) >= 10
  );

INSERT INTO public.websites (website_id)
VALUES ('manipal')
ON CONFLICT (website_id) DO NOTHING;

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

ALTER TABLE public.blog_admins
  ADD COLUMN IF NOT EXISTS id TEXT,
  ADD COLUMN IF NOT EXISTS name TEXT,
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'super_admin',
  ADD COLUMN IF NOT EXISTS password_hash TEXT,
  ADD COLUMN IF NOT EXISTS password_salt TEXT,
  ADD COLUMN IF NOT EXISTS recovery_hash TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now();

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
  ON public.blog_media (website_id, filename);`;

export function AdminSettings({ currentUser }: { currentUser: AdminUserPublic }) {
  const [settings, setSettings] = useState<CmsSettings | null>(null);
  const [supaStatus, setSupaStatus] = useState<{
    supabaseUrl: string;
    hasServiceRole: boolean;
    leadsReadable: boolean;
    extendedColumnsPresent: boolean;
    blogsExtendedColumnsPresent?: boolean;
    mediaTablePresent?: boolean;
    diagnosticMessage: string;
  } | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [nextPassword, setNextPassword] = useState('');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    void currentUser;
    adminCmsApi.getSettings().then((r) => setSettings(r.settings)).catch(() => {});
    adminCmsApi.getSupabaseStatus().then(setSupaStatus).catch(() => {});
  }, [currentUser]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    try {
      const res = await adminCmsApi.updateSettings(settings);
      setSettings(res.settings);
      setNotice({ type: 'ok', text: 'CMS & SEO defaults updated.' });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save settings.',
      });
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await authApi.changePassword({ currentPassword, newPassword: nextPassword });
      setCurrentPassword('');
      setNextPassword('');
      setNotice({ type: 'ok', text: 'Your admin password has been updated.' });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Password update failed.',
      });
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="font-serif font-semibold text-2xl sm:text-3xl text-neutral-950">
          Settings, Security &amp; Database Integration
        </h1>
        <p className="text-sm text-neutral-600 mt-1">
          Configure global SEO metadata, single-owner password security, and centralized Supabase connectivity.
        </p>
      </div>

      {notice && (
        <div
          className={`px-4 py-3 rounded-xl text-xs font-medium flex items-center justify-between gap-2 border ${
            notice.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice.text}</span>
          </span>
          <button type="button" onClick={() => setNotice(null)} className="underline ml-4">
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Global SEO & CTA Defaults */}
        {settings && (
          <form
            onSubmit={handleSaveSettings}
            className="lg:col-span-7 bg-white border border-neutral-200/80 rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-serif font-semibold text-lg text-neutral-950">
              University Branding &amp; SEO Defaults
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  University Name
                </label>
                <input
                  type="text"
                  disabled
                  value={settings.universityName}
                  className="w-full px-3 py-2 text-sm bg-neutral-100 border border-neutral-200 rounded-xl text-neutral-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Canonical Base URL
                </label>
                <input
                  type="url"
                  value={settings.defaultCanonicalBase}
                  onChange={(e) =>
                    setSettings({ ...settings, defaultCanonicalBase: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Site Tagline
              </label>
              <input
                type="text"
                value={settings.siteTagline}
                onChange={(e) => setSettings({ ...settings, siteTagline: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Counsellor Phone
                </label>
                <input
                  type="text"
                  value={settings.counsellorPhone}
                  onChange={(e) => setSettings({ ...settings, counsellorPhone: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Counsellor Email
                </label>
                <input
                  type="email"
                  value={settings.counsellorEmail}
                  onChange={(e) => setSettings({ ...settings, counsellorEmail: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Default Blog CTA Heading
                </label>
                <input
                  type="text"
                  value={settings.defaultBlogCtaHeading}
                  onChange={(e) =>
                    setSettings({ ...settings, defaultBlogCtaHeading: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Default CTA Button Text
                </label>
                <input
                  type="text"
                  value={settings.defaultBlogCtaButton}
                  onChange={(e) =>
                    setSettings({ ...settings, defaultBlogCtaButton: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Default OG Image URL
              </label>
              <input
                type="text"
                value={settings.defaultOgImage}
                onChange={(e) => setSettings({ ...settings, defaultOgImage: e.target.value })}
                placeholder="/assets/aistudio/image_b7777927.png"
                className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Default Blog CTA Description
              </label>
              <textarea
                rows={2}
                value={settings.defaultBlogCtaDescription}
                onChange={(e) =>
                  setSettings({ ...settings, defaultBlogCtaDescription: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F26522] hover:bg-[#D95212] text-white text-xs font-semibold"
            >
              <Save className="w-4 h-4" /> Save Settings
            </button>
          </form>
        )}

        {/* Password Change + Supabase Status */}
        <div className="lg:col-span-5 space-y-6">
          <form
            onSubmit={handleChangePassword}
            className="bg-white border border-neutral-200/80 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#F26522]" />
              <h2 className="font-serif font-semibold text-lg text-neutral-950">
                Change Password
              </h2>
            </div>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current Password"
              className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
            />
            <input
              type="password"
              required
              minLength={8}
              value={nextPassword}
              onChange={(e) => setNextPassword(e.target.value)}
              placeholder="New Password (min 8 chars)"
              className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
            />
            <button
              type="submit"
              className="px-5 py-2 rounded-full bg-neutral-950 text-white text-xs font-semibold"
            >
              Update Password
            </button>
          </form>

          {supaStatus && (
            <div className="bg-white border border-neutral-200/80 rounded-2xl p-6 space-y-3">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-[#F26522]" />
                <h2 className="font-serif font-semibold text-lg text-neutral-950">
                  Supabase Leads Diagnostics
                </h2>
              </div>
              <div className="text-xs space-y-1.5 text-neutral-700">
                <div>
                  <strong>Endpoint:</strong>{' '}
                  <span className="font-mono">{supaStatus.supabaseUrl}</span>
                </div>
                <div>
                  <strong>Leads Read Access:</strong>{' '}
                  {supaStatus.leadsReadable ? 'Connected' : 'Blocked'}
                </div>
                <div>
                  <strong>Leads Extended Columns:</strong>{' '}
                  {supaStatus.extendedColumnsPresent
                    ? 'Active (Full Schema)'
                    : 'Pending SQL Migration (Core Fallback Active)'}
                </div>
                <div>
                  <strong>Blog Posts Cloud Schema:</strong>{' '}
                  {supaStatus.blogsExtendedColumnsPresent
                    ? 'Active (Images, FAQs & SEO Persisted)'
                    : 'Pending SQL Migration (Run SQL below)'}
                </div>
                <div>
                  <strong>Media Cloud Table:</strong>{' '}
                  {supaStatus.mediaTablePresent
                    ? 'Active (blog_media ready)'
                    : 'Pending SQL Migration (Run SQL below)'}
                </div>
                <div>
                  <strong>Server Service Role Key:</strong>{' '}
                  {supaStatus.hasServiceRole ? 'Configured' : 'Not Configured'}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* SQL Migration Viewer */}
      <div className="bg-white border border-neutral-200/80 rounded-2xl p-6 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-serif font-semibold text-lg text-neutral-950">
              Supabase Schema Migration &amp; Hardened RLS SQL
            </h2>
            <p className="text-xs text-neutral-500">
              Full migration script located at <code className="font-mono">supabase/migrations/001_centralized_leads_and_cms.sql</code>
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard?.writeText(MIGRATION_SQL_PREVIEW);
                setNotice({ type: 'ok', text: 'SQL migration copied to clipboard.' });
              } catch {
                setNotice({ type: 'err', text: 'Clipboard unavailable — select and copy SQL manually.' });
              }
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-neutral-300 text-xs font-semibold hover:bg-neutral-50"
          >
            <Copy className="w-3.5 h-3.5" /> Copy SQL
          </button>
        </div>
        <pre className="p-4 rounded-xl bg-neutral-950 text-neutral-200 text-xs font-mono overflow-x-auto leading-relaxed">
          {MIGRATION_SQL_PREVIEW}
        </pre>
      </div>
    </div>
  );
}
