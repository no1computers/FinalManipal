import React, { useEffect, useState } from 'react';
import { Copy, Trash2, Upload } from 'lucide-react';
import { SafeImage } from '../../components/BrandElements';
import { adminCmsApi } from '../../services/cmsApi';
import type { MediaAsset } from '../../types/cms';

export function AdminMediaLibrary() {
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [alt, setAlt] = useState('');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');

  const load = () => {
    adminCmsApi.getMedia().then((r) => setMedia(r.media)).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    Array.from(files).forEach((file) => {
      if (file.size > 5 * 1024 * 1024) {
        setMessage(`"${file.name}" exceeds the 5 MB limit.`);
        return;
      }
      const reader = new FileReader();
      reader.onload = async () => {
        if (typeof reader.result !== 'string') return;
        try {
          await adminCmsApi.uploadMedia({
            filename: file.name,
            dataUrl: reader.result,
            alt: alt || file.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' '),
            title: title || file.name.replace(/\.[^.]+$/, ''),
          });
          setMessage(`Uploaded ${file.name}.`);
          setAlt('');
          setTitle('');
          load();
        } catch (err) {
          setMessage(err instanceof Error ? err.message : 'Upload failed.');
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleDelete = async (id: string) => {
    try {
      await adminCmsApi.deleteMedia(id);
      setMessage('Asset deleted.');
      load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Delete failed.');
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

      {message && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-xs font-medium">
          {message}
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
                  onClick={() => {
                    navigator.clipboard?.writeText(m.url);
                    setMessage(`Copied URL: ${m.url}`);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-700 hover:text-[#D95212]"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy URL
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(m.id)}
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
    </div>
  );
}
