import React, { useEffect, useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { adminCmsApi } from '../../services/cmsApi';
import type { BlogCategory } from '../../types/cms';
import { slugify } from '../../utils/seoHelpers';

export function AdminCategories() {
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [message, setMessage] = useState('');

  const load = () => {
    adminCmsApi.getCategories().then((r) => setCategories(r.categories)).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await adminCmsApi.updateCategory(editingId, {
          name,
          slug: slug || slugify(name),
          description,
        });
        setMessage('Category updated.');
      } else {
        await adminCmsApi.createCategory({ name, slug: slug || slugify(name), description });
        setMessage('Category created.');
      }
      setEditingId(null);
      setName('');
      setSlug('');
      setDescription('');
      load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Action failed.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await adminCmsApi.deleteCategory(id);
      setMessage('Category deleted.');
      load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to delete category.');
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

      {message && (
        <div className="bg-orange-50 border border-orange-200 text-neutral-900 px-4 py-2.5 rounded-xl text-xs font-medium">
          {message}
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
                  onClick={() => handleDelete(c.id)}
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
    </div>
  );
}
