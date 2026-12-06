import { useEffect, useState } from 'react';
import {
  Copy,
  Edit3,
  Eye,
  FilePlus2,
  Globe,
  Search,
  Trash2,
} from 'lucide-react';
import { adminCmsApi } from '../../services/cmsApi';
import type { BlogCategory, BlogPost } from '../../types/cms';
import { formatReadableDate } from '../../utils/seoHelpers';

interface AdminBlogsListProps {
  onNavigate: (path: string) => void;
}

export function AdminBlogsList({ onNavigate }: AdminBlogsListProps) {
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<BlogPost | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'warn' | 'err'; text: string } | null>(null);
  const [cloudIssue, setCloudIssue] = useState<string>('');

  const loadData = () => {
    setLoading(true);
    Promise.all([
      adminCmsApi.getBlogs({
        status: statusFilter,
        categoryId: categoryFilter,
        search: search.trim() || undefined,
      }),
      adminCmsApi.getCategories(),
      adminCmsApi.getSupabaseStatus().catch(() => null),
    ])
      .then(([bRes, cRes, sRes]) => {
        setBlogs(bRes.blogs);
        setCategories(cRes.categories);
        if (sRes) {
          const issues: string[] = [];
          if (!sRes.hasServiceRole) {
            issues.push('SUPABASE_SERVICE_ROLE_KEY is missing in server environment');
          }
          if (sRes.blogsExtendedColumnsPresent === false || sRes.mediaTablePresent === false) {
            issues.push('Supabase blog/media SQL migration is pending');
          }
          setCloudIssue(issues.join(' & '));
        }
      })
      .catch((err) => {
        setNotice({
          type: 'err',
          text: err instanceof Error ? err.message : 'Unable to load blog articles.',
        });
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, [statusFilter, categoryFilter, search]);

  useEffect(() => {
    if (!deleteTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDeleteTarget(null);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [deleteTarget]);

  const handleTogglePublish = async (post: BlogPost) => {
    const nextStatus = post.status === 'published' ? 'draft' : 'published';
    try {
      const res = await adminCmsApi.updateBlogStatus(post.id, nextStatus);
      setNotice(
        res.cloudSync && !res.cloudSync.synced
          ? {
              type: 'warn',
              text: `"${post.title}" moved to ${nextStatus} locally only (not synced to Supabase: ${res.cloudSync.reason || 'missing service role key'}).`,
            }
          : { type: 'ok', text: `"${post.title}" moved to ${nextStatus}.` }
      );
      loadData();
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update status.',
      });
    }
  };

  const handleDuplicate = async (post: BlogPost) => {
    try {
      const res = await adminCmsApi.duplicateBlog(post.id);
      setNotice({ type: 'ok', text: `Duplicated as "${res.blog.title}".` });
      loadData();
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Duplicate failed.',
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminCmsApi.deleteBlog(deleteTarget.id);
      setNotice({ type: 'ok', text: `Deleted "${deleteTarget.title}".` });
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Delete failed.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif font-semibold text-2xl sm:text-3xl text-neutral-950">
            All Blogs
          </h1>
          <p className="text-sm text-neutral-600 mt-1">
            Create, review, schedule, duplicate, publish, and optimize Online Manipal articles.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/admin/blog-editor')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F26522] hover:bg-[#D95212] text-white text-sm font-semibold self-start"
        >
          <FilePlus2 className="w-4 h-4" />
          <span>New Blog</span>
        </button>
      </div>

      {cloudIssue && (
        <div className="px-4 py-3 rounded-xl text-xs font-medium bg-amber-50 border border-amber-200 text-amber-900 flex items-center justify-between gap-4">
          <span>
            Cloud Backup Notice: {cloudIssue}. Set <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code> in Render &rarr; Environment and run the migration SQL so blog edits and images persist across server restarts.
          </span>
          <button
            type="button"
            onClick={() => onNavigate('/admin/settings')}
            className="underline font-semibold shrink-0"
          >
            View Settings
          </button>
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

      {/* Filters */}
      <div className="bg-white border border-neutral-200/80 rounded-2xl p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, slug, or keyword..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F26522]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 text-sm bg-neutral-50 border border-neutral-200 rounded-xl"
        >
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="pending_review">Pending Review</option>
          <option value="scheduled">Scheduled</option>
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3.5 py-2 text-sm bg-neutral-50 border border-neutral-200 rounded-xl"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-neutral-200/80 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50 text-xs font-semibold text-neutral-600 uppercase">
                <th className="py-3.5 px-4">Article</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Updated</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-neutral-500">
                    Loading articles...
                  </td>
                </tr>
              ) : blogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-neutral-500">
                    No blog articles match the selected filters.
                  </td>
                </tr>
              ) : (
                blogs.map((b) => (
                  <tr key={b.id} className="hover:bg-neutral-50/70">
                    <td className="py-3.5 px-4 max-w-md">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/admin/blog-editor/${b.id}`)}
                        className="font-semibold text-neutral-950 hover:text-[#D95212] text-left line-clamp-1"
                      >
                        {b.title}
                      </button>
                      <div className="text-xs text-neutral-500 font-mono truncate mt-0.5">
                        /blogs/{b.slug}/
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-neutral-700 whitespace-nowrap">
                      {b.categoryName}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          b.status === 'published'
                            ? 'bg-emerald-100 text-emerald-700'
                            : b.status === 'scheduled'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-neutral-500 whitespace-nowrap">
                      {formatReadableDate(b.updatedAt)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onNavigate(`/admin/blog-editor/${b.id}`)}
                          title="Edit"
                          className="p-2 rounded-lg hover:bg-neutral-200/70 text-neutral-700"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate(
                              b.status === 'published'
                                ? `/blogs/${b.slug}/`
                                : `/admin/preview/${b.id}`
                            )
                          }
                          title="Preview"
                          className="p-2 rounded-lg hover:bg-neutral-200/70 text-neutral-700"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTogglePublish(b)}
                          title={b.status === 'published' ? 'Unpublish to Draft' : 'Publish Now'}
                          className="p-2 rounded-lg hover:bg-emerald-50 text-emerald-700"
                        >
                          <Globe className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicate(b)}
                          title="Duplicate"
                          className="p-2 rounded-lg hover:bg-neutral-200/70 text-neutral-700"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(b)}
                          title="Delete"
                          className="p-2 rounded-lg hover:bg-red-50 text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeleteTarget(null);
          }}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="font-serif font-semibold text-xl text-neutral-950">
              Delete Blog Post?
            </h3>
            <p className="mt-2 text-sm text-neutral-600">
              Are you sure you want to permanently delete{' '}
              <strong className="text-neutral-900">{deleteTarget.title}</strong>? This action cannot
              be undone.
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
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
