import React, { useEffect, useState } from 'react';
import { Edit3, Plus, Trash2, User } from 'lucide-react';
import { adminCmsApi } from '../../services/cmsApi';
import type { BlogAuthor } from '../../types/cms';

export function AdminAuthors() {
  const [authors, setAuthors] = useState<BlogAuthor[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [email, setEmail] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [message, setMessage] = useState('');

  const load = () => {
    adminCmsApi.getAuthors().then((r) => setAuthors(r.authors)).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { name, role, email, bio, avatarUrl };
      if (editingId) {
        await adminCmsApi.updateAuthor(editingId, payload);
        setMessage('Author profile updated.');
      } else {
        await adminCmsApi.createAuthor(payload);
        setMessage('Author profile created.');
      }
      setEditingId(null);
      setName('');
      setRole('');
      setEmail('');
      setBio('');
      setAvatarUrl('');
      load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Action failed.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await adminCmsApi.deleteAuthor(id);
      setMessage('Author removed.');
      load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to delete author.');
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
            {editingId ? 'Edit Author' : 'Add Author'}
          </h2>
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">Full Name *</label>
            <input
              type="text"
              required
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
                <div className="w-10 h-10 rounded-full bg-orange-100 text-[#D95212] flex items-center justify-center shrink-0">
                  <User className="w-5 h-5" />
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
                  className="p-2 rounded-lg hover:bg-neutral-100 text-neutral-700"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(a.id)}
                  className="p-2 rounded-lg hover:bg-red-50 text-red-600"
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
