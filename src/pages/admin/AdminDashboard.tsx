import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileEdit,
  FilePlus2,
  FileText,
  FolderTree,
  Inbox,
  Users,
} from 'lucide-react';
import { adminCmsApi } from '../../services/cmsApi';
import type { AdminStats } from '../../services/cmsApi';
import type { BlogPost, LeadRecord } from '../../types/cms';
import { formatReadableDate } from '../../utils/seoHelpers';

interface AdminDashboardProps {
  onNavigate: (path: string) => void;
}

export function AdminDashboard({ onNavigate }: AdminDashboardProps) {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [recentBlogs, setRecentBlogs] = useState<BlogPost[]>([]);
  const [recentLeads, setRecentLeads] = useState<LeadRecord[]>([]);
  const [supaStatus, setSupaStatus] = useState<{
    hasServiceRole: boolean;
    leadsReadable: boolean;
    extendedColumnsPresent: boolean;
    blogsExtendedColumnsPresent?: boolean;
    mediaTablePresent?: boolean;
  } | null>(null);

  useEffect(() => {
    adminCmsApi.getStats().then((r) => setStats(r.stats)).catch(() => {});
    adminCmsApi
      .getBlogs()
      .then((r) => setRecentBlogs(r.blogs.slice(0, 5)))
      .catch(() => {});
    adminCmsApi
      .getLeads()
      .then((r) => setRecentLeads(r.leads.slice(0, 5)))
      .catch(() => setRecentLeads([]));
    adminCmsApi
      .getSupabaseStatus()
      .then((r) => setSupaStatus(r))
      .catch(() => {});
  }, []);

  const cards = [
    {
      label: 'Total Blogs',
      value: stats?.totalBlogs ?? '—',
      Icon: FileText,
      tone: 'bg-neutral-100 text-neutral-900',
    },
    {
      label: 'Published',
      value: stats?.publishedBlogs ?? '—',
      Icon: CheckCircle2,
      tone: 'bg-emerald-100 text-emerald-700',
    },
    {
      label: 'Drafts & Review',
      value: stats ? stats.draftBlogs + stats.pendingBlogs : '—',
      Icon: FileEdit,
      tone: 'bg-amber-100 text-amber-700',
    },
    {
      label: 'Scheduled',
      value: stats?.scheduledBlogs ?? '—',
      Icon: Clock,
      tone: 'bg-blue-100 text-blue-700',
    },
    {
      label: 'Categories',
      value: stats?.categoriesCount ?? '—',
      Icon: FolderTree,
      tone: 'bg-purple-100 text-purple-700',
    },
    {
      label: 'Authors',
      value: stats?.authorsCount ?? '—',
      Icon: Users,
      tone: 'bg-indigo-100 text-indigo-700',
    },
    {
      label: 'Supabase Leads',
      value: stats?.leadsCount ?? '—',
      Icon: Inbox,
      tone: 'bg-orange-100 text-[#D95212]',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif font-semibold text-2xl sm:text-3xl text-neutral-950">
            Online Manipal Editorial &amp; Lead Dashboard
          </h1>
          <p className="text-sm text-neutral-600 mt-1">
            Live overview of published content, SEO pipeline, and centralized Supabase student enquiries.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/admin/blog-editor')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F26522] hover:bg-[#D95212] text-white text-sm font-semibold shadow-xs self-start"
        >
          <FilePlus2 className="w-4 h-4" />
          <span>New Blog Article</span>
        </button>
      </div>

      {/* Supabase Schema/RLS Status Banner if action needed */}
      {supaStatus &&
        (!supaStatus.extendedColumnsPresent ||
          !supaStatus.hasServiceRole ||
          supaStatus.blogsExtendedColumnsPresent === false ||
          supaStatus.mediaTablePresent === false) && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-amber-900 space-y-1">
                <div className="font-semibold">Supabase Cloud Persistence &amp; Schema Advisory</div>
                <p>
                  {(!supaStatus.extendedColumnsPresent ||
                    supaStatus.blogsExtendedColumnsPresent === false ||
                    supaStatus.mediaTablePresent === false)
                    ? 'Some Supabase columns or the blog_media table are missing. Run `supabase/migrations/001_centralized_leads_and_cms.sql` in Supabase SQL Editor so leads, blog images, FAQs, and uploaded media persist reliably.'
                    : 'All Supabase lead, blog, and media schemas are active.'}{' '}
                  {!supaStatus.hasServiceRole &&
                    'Set `SUPABASE_SERVICE_ROLE_KEY` in Render Environment Variables so new blogs and uploaded images never disappear after server restarts.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/admin/settings')}
              className="text-xs font-semibold text-amber-900 underline shrink-0"
            >
              View SQL
            </button>
          </div>
        )}

      {/* Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-4">
        {cards.map(({ label, value, Icon, tone }) => (
          <div
            key={label}
            className="bg-white border border-neutral-200/80 rounded-2xl p-4 shadow-2xs"
          >
            <div className={`w-9 h-9 rounded-xl ${tone} flex items-center justify-center mb-3`}>
              <Icon className="w-4 h-4" />
            </div>
            <div className="text-2xl font-bold text-neutral-950 tabular-nums">{value}</div>
            <div className="text-xs text-neutral-500 mt-0.5">{label}</div>
          </div>
        ))}
      </div>

      {/* Two-Column Recent Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Recent Blogs */}
        <div className="bg-white border border-neutral-200/80 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif font-semibold text-lg text-neutral-950">Recent Articles</h2>
            <button
              type="button"
              onClick={() => onNavigate('/admin/blogs')}
              className="text-xs font-semibold text-[#D95212] inline-flex items-center gap-1"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-neutral-100">
            {recentBlogs.map((b) => (
              <div key={b.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onNavigate(`/admin/blog-editor/${b.id}`)}
                    className="text-sm font-semibold text-neutral-900 hover:text-[#D95212] truncate block text-left w-full"
                  >
                    {b.title}
                  </button>
                  <div className="text-xs text-neutral-500 mt-0.5">
                    {b.categoryName} · Updated {formatReadableDate(b.updatedAt)}
                  </div>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                    b.status === 'published'
                      ? 'bg-emerald-100 text-emerald-700'
                      : b.status === 'scheduled'
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {b.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Leads */}
        <div className="bg-white border border-neutral-200/80 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif font-semibold text-lg text-neutral-950">
              Latest Student Leads (Supabase)
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('/admin/leads')}
              className="text-xs font-semibold text-[#D95212] inline-flex items-center gap-1"
            >
              Manage Leads <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {recentLeads.length === 0 ? (
            <div className="py-10 text-center text-sm text-neutral-500">
              No student leads recorded yet. Enquiries from any admission form will appear here immediately.
            </div>
          ) : (
            <div className="divide-y divide-neutral-100">
              {recentLeads.map((lead, idx) => (
                <div key={lead.id ?? idx} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-neutral-900 truncate">
                      {lead.name} · <span className="font-normal text-neutral-600">{lead.phone}</span>
                    </div>
                    <div className="text-xs text-neutral-500 truncate mt-0.5">{lead.course}</div>
                  </div>
                  <span className="text-[11px] text-neutral-500 shrink-0">
                    {formatReadableDate(lead.created_at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
