import React, { useEffect, useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { adminCmsApi } from '../../services/cmsApi';
import type { BlogCategory } from '../../types/cms';
import { slugify } from '../../utils/seoHelpers';

export function AdminCategories({ onBlogsMutated }: { onBlogsMutated?: () => void }) {
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<BlogCategory | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const load = () => {
    adminCmsApi
      .getCategories()
      .then((r) => setCategories(r.categories))
      .catch((err) =>
        setNotice({
          type: 'err',
          text: err instanceof Error ? err.message : 'Unable to load categories.',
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await adminCmsApi.updateCategory(editingId, {
          name,
          slug: slug || slugify(name),
          description,
        });
        setNotice({ type: 'ok', text: 'Category updated and synced.' });
      } else {
        await adminCmsApi.createCategory({ name, slug: slug || slugify(name), description });
        setNotice({ type: 'ok', text: 'Category created and synced.' });
      }
      setEditingId(null);
      setName('');
      setSlug('');
      setDescription('');
      load();
      onBlogsMutated?.();
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Action failed.' });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminCmsApi.deleteCategory(deleteTarget.id);
      setNotice({ type: 'ok', text: `Deleted category "${deleteTarget.name}".` });
      if (editingId === deleteTarget.id) {
        setEditingId(null);
        setName('');
        setSlug('');
        setDescription('');
      }
      setDeleteTarget(null);
      load();
      onBlogsMutated?.();
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to delete category.',
      });
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif font-semibold text-2xl sm:text-3xl text-neutral-950">
          Categories Management
        </h1>
        <p className="text-sm text-neutral-600 mt-1">
          Organize Online Manipal articles into clean SEO category archives (`/blogs/category/:slug/`).
        </p>
      </div>

      {notice && (
        <div
          className={`px-4 py-2.5 rounded-xl text-xs font-medium flex items-center justify-between border ${
            notice.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} className="underline ml-4">
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 bg-white border border-neutral-200/80 rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-serif font-semibold text-lg text-neutral-950">
            {editingId ? 'Edit Category' : 'Add New Category'}
          </h2>
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">Name *</label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!editingId) setSlug(slugify(e.target.value));
              }}
              placeholder="e.g. Executive Education"
              className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">URL Slug</label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(slugify(e.target.value))}
              placeholder="executive-education"
              className="w-full px-3 py-2 text-sm font-mono border border-neutral-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F26522] hover:bg-[#D95212] text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{editingId ? 'Update Category' : 'Create Category'}</span>
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setName('');
                  setSlug('');
                  setDescription('');
                }}
                className="px-4 py-2 rounded-full border border-neutral-300 text-xs font-semibold"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-8 bg-white border border-neutral-200/80 rounded-2xl divide-y divide-neutral-100">
          {categories.map((c) => (
            <div key={c.id} className="p-4 sm:p-5 flex items-start justify-between gap-4">
              <div>
                <div className="font-semibold text-neutral-950">{c.name}</div>
                <div className="text-xs font-mono text-[#D95212] mt-0.5">/blogs/category/{c.slug}/</div>
                {c.description && <p className="text-xs text-neutral-600 mt-1">{c.description}</p>}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(c.id);
                    setName(c.name);
                    setSlug(c.slug);
                    setDescription(c.description);
                  }}
                  className="p-2 rounded-lg hover:bg-neutral-100 text-neutral-700"
                  title="Edit"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(c)}
                  className="p-2 rounded-lg hover:bg-red-50 text-red-600"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {deleteTarget && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeleteTarget(null);
          }}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="font-serif font-semibold text-xl text-neutral-950">
              Delete Category?
            </h3>
            <p className="mt-2 text-sm text-neutral-600">
              Delete <strong className="text-neutral-900">{deleteTarget.name}</strong>? Any articles
              in this category will be reassigned to a remaining category automatically.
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
                Delete Category
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
