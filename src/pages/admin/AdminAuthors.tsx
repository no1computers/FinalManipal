import React, { useEffect, useState } from 'react';
import { Edit3, Plus, Trash2, User } from 'lucide-react';
import { adminCmsApi } from '../../services/cmsApi';
import type { BlogAuthor } from '../../types/cms';

export function AdminAuthors({ onBlogsMutated }: { onBlogsMutated?: () => void }) {
  const [authors, setAuthors] = useState<BlogAuthor[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [email, setEmail] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<BlogAuthor | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const load = () => {
    adminCmsApi
      .getAuthors()
      .then((r) => setAuthors(r.authors))
      .catch((err) =>
        setNotice({
          type: 'err',
          text: err instanceof Error ? err.message : 'Unable to load authors.',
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
      const payload = { name, role, email, bio, avatarUrl };
      if (editingId) {
        await adminCmsApi.updateAuthor(editingId, payload);
        setNotice({ type: 'ok', text: 'Author profile updated and synced.' });
      } else {
        await adminCmsApi.createAuthor(payload);
        setNotice({ type: 'ok', text: 'Author profile created and synced.' });
      }
      setEditingId(null);
      setName('');
      setRole('');
      setEmail('');
      setBio('');
      setAvatarUrl('');
      load();
      onBlogsMutated?.();
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Action failed.' });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminCmsApi.deleteAuthor(deleteTarget.id);
      setNotice({ type: 'ok', text: `Removed author "${deleteTarget.name}".` });
      if (editingId === deleteTarget.id) {
        setEditingId(null);
        setName('');
        setRole('');
        setEmail('');
        setBio('');
        setAvatarUrl('');
      }
      setDeleteTarget(null);
      load();
      onBlogsMutated?.();
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to delete author.',
      });
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif font-semibold text-2xl sm:text-3xl text-neutral-950">
          Authors Management
        </h1>
        <p className="text-sm text-neutral-600 mt-1">
          Manage faculty and editorial author bios displayed on published articles and JSON-LD schema.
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
            {editingId ? 'Edit Author' : 'Add Author'}
          </h2>
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">Full Name *</label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Dr. Meera Subramanian"
              className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Designation / Role *
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="Associate Professor · AI & Data Science"
              className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="faculty@onlinemanipal.edu"
              className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Avatar URL (Optional)
            </label>
            <input
              type="text"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="/uploads/media/author.jpg or https://..."
              className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">Bio</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F26522] hover:bg-[#D95212] text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{editingId ? 'Update Author' : 'Create Author'}</span>
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setName('');
                  setRole('');
                  setEmail('');
                  setBio('');
                  setAvatarUrl('');
                }}
                className="px-4 py-2 rounded-full border border-neutral-300 text-xs font-semibold"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-8 bg-white border border-neutral-200/80 rounded-2xl divide-y divide-neutral-100">
          {authors.map((a) => (
            <div key={a.id} className="p-4 sm:p-5 flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-orange-100 text-[#D95212] flex items-center justify-center shrink-0 overflow-hidden">
                  {a.avatarUrl ? (
                    <img src={a.avatarUrl} alt={a.name} className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <div className="font-semibold text-neutral-950">{a.name}</div>
                  <div className="text-xs text-[#D95212]">{a.role}</div>
                  {a.bio && <p className="text-xs text-neutral-600 mt-1">{a.bio}</p>}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(a.id);
                    setName(a.name);
                    setRole(a.role);
                    setEmail(a.email);
                    setBio(a.bio);
                    setAvatarUrl(a.avatarUrl);
                  }}
                  title="Edit"
                  className="p-2 rounded-lg hover:bg-neutral-100 text-neutral-700"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(a)}
                  title="Delete"
                  className="p-2 rounded-lg hover:bg-red-50 text-red-600"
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
            <h3 className="font-serif font-semibold text-xl text-neutral-950">Remove Author?</h3>
            <p className="mt-2 text-sm text-neutral-600">
              Remove <strong className="text-neutral-900">{deleteTarget.name}</strong>? Articles
              assigned to this author will automatically be reassigned to a remaining author.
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
                Remove Author
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
