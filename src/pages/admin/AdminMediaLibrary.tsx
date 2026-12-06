import React, { useEffect, useState } from 'react';
import { Copy, Trash2, Upload } from 'lucide-react';
import { SafeImage } from '../../components/BrandElements';
import { adminCmsApi } from '../../services/cmsApi';
import type { MediaAsset } from '../../types/cms';

export function AdminMediaLibrary() {
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [alt, setAlt] = useState('');
  const [title, setTitle] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<MediaAsset | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'warn' | 'err'; text: string } | null>(null);
  const [mediaCloudIssue, setMediaCloudIssue] = useState<string>('');

  const load = () => {
    Promise.all([
      adminCmsApi.getMedia(),
      adminCmsApi.getSupabaseStatus().catch(() => null),
    ])
      .then(([r, sRes]) => {
        setMedia(r.media);
        if (sRes) {
          const issues: string[] = [];
          if (!sRes.hasServiceRole) issues.push('SUPABASE_SERVICE_ROLE_KEY is not set');
          if (sRes.mediaTablePresent === false) issues.push('public.blog_media table SQL is not applied yet');
          setMediaCloudIssue(issues.join(' and '));
        }
      })
      .catch((err) =>
        setNotice({
          type: 'err',
          text: err instanceof Error ? err.message : 'Unable to load media library.',
        })
      );
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!deleteTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDeleteTarget(null);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [deleteTarget]);

  const copyUrlSafely = async (url: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setNotice({ type: 'ok', text: `Copied URL: ${url}` });
        return;
      }
    } catch {
      // Fallback below
    }
    const ta = document.createElement('textarea');
    ta.value = url;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    setNotice(
      ok
        ? { type: 'ok', text: `Copied URL: ${url}` }
        : { type: 'err', text: `Copy manually: ${url}` }
    );
  };

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    Array.from(files).forEach((file) => {
      if (file.size > 5 * 1024 * 1024) {
        setNotice({ type: 'err', text: `"${file.name}" exceeds the 5 MB limit.` });
        return;
      }
      const reader = new FileReader();
      reader.onload = async () => {
        if (typeof reader.result !== 'string') return;
        try {
          const res = await adminCmsApi.uploadMedia({
            filename: file.name,
            dataUrl: reader.result,
            alt: alt || file.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' '),
            title: title || file.name.replace(/\.[^.]+$/, ''),
          });
          if (res.cloudSync && !res.cloudSync.synced) {
            setNotice({
              type: 'warn',
              text: `Uploaded ${file.name} locally, NOT backed up to Supabase (${res.cloudSync.reason || 'check SUPABASE_SERVICE_ROLE_KEY & migration SQL'}).`,
            });
          } else {
            setNotice({ type: 'ok', text: `Uploaded ${file.name} and synced to Supabase cloud.` });
          }
          setAlt('');
          setTitle('');
          load();
        } catch (err) {
          setNotice({
            type: 'err',
            text: err instanceof Error ? err.message : 'Upload failed.',
          });
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminCmsApi.deleteMedia(deleteTarget.id);
      setNotice({ type: 'ok', text: `Deleted "${deleteTarget.title}".` });
      setDeleteTarget(null);
      load();
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Delete failed.',
      });
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif font-semibold text-2xl sm:text-3xl text-neutral-950">
          Media Library
        </h1>
        <p className="text-sm text-neutral-600 mt-1">
          Upload and manage featured images (1200×628 recommended) and inline editorial visuals.
        </p>
      </div>

      {mediaCloudIssue && (
        <div className="px-4 py-3 rounded-xl text-xs font-medium bg-amber-50 border border-amber-200 text-amber-900">
          Cloud Media Backup Warning: {mediaCloudIssue}. Without cloud media backup, uploaded images can disappear when Render restarts the server. Check Settings &amp; SQL Migration.
        </div>
      )}

      {notice && (
        <div
          className={`px-4 py-2.5 rounded-xl text-xs font-medium flex items-center justify-between border ${
            notice.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : notice.type === 'warn'
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} className="underline ml-4 shrink-0">
            Dismiss
          </button>
        </div>
      )}

      {/* Upload Card */}
      <div className="bg-white border border-dashed border-neutral-300 rounded-2xl p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Optional Image Title"
            className="px-3.5 py-2 text-sm border border-neutral-200 rounded-xl"
          />
          <input
            type="text"
            value={alt}
            onChange={(e) => setAlt(e.target.value)}
            placeholder="Optional SEO Alt Text"
            className="px-3.5 py-2 text-sm border border-neutral-200 rounded-xl"
          />
        </div>
        <label className="flex flex-col items-center justify-center py-6 rounded-xl bg-neutral-50 hover:bg-orange-50/40 border border-neutral-200 cursor-pointer transition-colors">
          <Upload className="w-6 h-6 text-[#F26522] mb-2" />
          <span className="text-sm font-semibold text-neutral-900">
            Click to upload PNG, JPG, WEBP or GIF (max 5 MB)
          </span>
          <input
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={(e) => {
              handleFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </label>
      </div>

      {/* Grid */}
      {media.length === 0 ? (
        <div className="bg-white border border-neutral-200/80 rounded-2xl p-10 text-center text-sm text-neutral-500">
          No media assets uploaded yet. Upload an image above to use in blog posts.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {media.map((m) => (
            <div
              key={m.id}
              className="bg-white border border-neutral-200/80 rounded-2xl overflow-hidden flex flex-col"
            >
              <div className="aspect-[16/10] bg-neutral-100 overflow-hidden">
                <SafeImage src={m.url} alt={m.alt} className="w-full h-full object-cover" />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-neutral-950 truncate">{m.title}</div>
                  <div className="text-xs text-neutral-500 line-clamp-2 mt-0.5">{m.alt}</div>
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-neutral-100">
                  <button
                    type="button"
                    onClick={() => void copyUrlSafely(m.url)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-700 hover:text-[#D95212]"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy URL
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(m)}
                    className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                    title="Delete Asset"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {deleteTarget && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeleteTarget(null);
          }}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="font-serif font-semibold text-xl text-neutral-950">Delete Media Asset?</h3>
            <p className="mt-2 text-sm text-neutral-600">
              Permanently delete <strong className="text-neutral-900">{deleteTarget.title}</strong>? Any
              articles embedding this file path will no longer display it.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-full border border-neutral-300 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-5 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white text-sm font-semibold"
              >
                Delete Asset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
