import React, { useEffect, useState } from 'react';
import { CheckCircle2, Database, KeyRound, Save } from 'lucide-react';
import { adminCmsApi, authApi } from '../../services/cmsApi';
import type { AdminUserPublic, CmsSettings } from '../../types/cms';

export function AdminSettings({ currentUser }: { currentUser: AdminUserPublic }) {
  const [settings, setSettings] = useState<CmsSettings | null>(null);
  const [supaStatus, setSupaStatus] = useState<{
    supabaseUrl: string;
    hasServiceRole: boolean;
    leadsReadable: boolean;
    extendedColumnsPresent: boolean;
    blogsExtendedColumnsPresent?: boolean;
    mediaTablePresent?: boolean;
    blogsCloudPersisted?: boolean;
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
      setNotice({ type: 'ok', text: 'CMS & SEO defaults updated and synced to cloud.' });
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
          Settings &amp; Security
        </h1>
        <p className="text-sm text-neutral-600 mt-1">
          Configure global SEO metadata, single-owner password security, and automatic cloud persistence.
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

        {/* Password Change + Automatic Cloud Persistence */}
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
                  Automatic Cloud Persistence
                </h2>
              </div>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Blogs, featured images, categories, authors, settings, and deletions synchronize automatically to Supabase without any manual setup.
              </p>
              <div className="text-xs space-y-2 text-neutral-700 pt-1">
                <div>
                  <strong>Cloud Project:</strong>{' '}
                  <span className="font-mono break-all">{supaStatus.supabaseUrl}</span>
                </div>
                <div>
                  <strong>Auto-Save &amp; Sync:</strong>{' '}
                  {supaStatus.hasServiceRole ? (
                    <span className="text-emerald-700 font-semibold">
                      Active (Blogs, Images, Categories, Authors &amp; Deletions Auto-Saved)
                    </span>
                  ) : (
                    <span className="text-amber-700 font-semibold">
                      Local Only (Set SUPABASE_SERVICE_ROLE_KEY in host environment for cloud sync)
                    </span>
                  )}
                </div>
                <div>
                  <strong>Media Cloud Backup:</strong>{' '}
                  {supaStatus.hasServiceRole ? (
                    <span className="text-emerald-700 font-semibold">Active</span>
                  ) : (
                    <span className="text-neutral-500">Inactive without service role key</span>
                  )}
                </div>
                <div>
                  <strong>Student Leads Database:</strong>{' '}
                  {supaStatus.leadsReadable ? (
                    <span className="text-emerald-700 font-semibold">Connected</span>
                  ) : (
                    <span className="text-red-600 font-semibold">Needs Attention</span>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
