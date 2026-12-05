import { useEffect, useState } from 'react';
import { AlertCircle, Download, RefreshCw, Search } from 'lucide-react';
import { adminCmsApi } from '../../services/cmsApi';
import type { LeadRecord, LeadStatus } from '../../types/cms';
import { formatReadableDate } from '../../utils/seoHelpers';

export function AdminLeads() {
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [search, setSearch] = useState('');
  const [sourceType, setSourceType] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadLeads = () => {
    setLoading(true);
    setErrorMsg('');
    adminCmsApi
      .getLeads({
        search: search.trim() || undefined,
        sourceType,
        status: statusFilter,
      })
      .then((res) => setLeads(res.leads))
      .catch((err) => {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Unable to fetch leads from Supabase.'
        );
        setLeads([]);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadLeads();
  }, [search, sourceType, statusFilter]);

  const handleStatusChange = async (id: string | number | undefined, nextStatus: LeadStatus) => {
    if (!id) return;
    try {
      await adminCmsApi.updateLeadStatus(id, nextStatus);
      setNotice({ type: 'ok', text: 'Lead status updated in Supabase.' });
      loadLeads();
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update lead status.',
      });
    }
  };

  const handleExportCsv = async () => {
    try {
      const blob = await adminCmsApi.downloadLeadsCsv();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `online-manipal-leads-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'CSV export failed.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif font-semibold text-2xl sm:text-3xl text-neutral-950">
            Student Leads (Centralized Supabase)
          </h1>
          <p className="text-sm text-neutral-600 mt-1">
            Live student admission enquiries synced with Supabase `public.leads` across website forms and blog CTAs.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start">
          <button
            type="button"
            onClick={loadLeads}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-neutral-300 bg-white text-xs font-semibold text-neutral-800 hover:bg-neutral-50"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>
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

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-2xl text-xs sm:text-sm flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold">Supabase Leads Query Issue</div>
            <p className="mt-0.5">{errorMsg}</p>
          </div>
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
            placeholder="Search by student name, email, phone, course, or article..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F26522]"
          />
        </div>
        <select
          value={sourceType}
          onChange={(e) => setSourceType(e.target.value)}
          className="px-3.5 py-2 text-sm bg-neutral-50 border border-neutral-200 rounded-xl"
        >
          <option value="all">All Sources</option>
          <option value="website">Website Forms</option>
          <option value="blog">Blog Articles</option>
          <option value="admission_page">Admission Process</option>
          <option value="landing_page">Landing Page</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 text-sm bg-neutral-50 border border-neutral-200 rounded-xl"
        >
          <option value="all">All Statuses</option>
          <option value="new">New</option>
          <option value="contacted">Contacted</option>
          <option value="qualified">Qualified</option>
          <option value="enrolled">Enrolled</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {/* Leads Table */}
      <div className="bg-white border border-neutral-200/80 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50 text-xs font-semibold text-neutral-600 uppercase">
                <th className="py-3.5 px-4">Student</th>
                <th className="py-3.5 px-4">Contact</th>
                <th className="py-3.5 px-4">Program / Course</th>
                <th className="py-3.5 px-4">Origin / Blog Source</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-neutral-500">
                    Loading Supabase leads...
                  </td>
                </tr>
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-neutral-500">
                    No leads found matching your criteria.
                  </td>
                </tr>
              ) : (
                leads.map((lead, idx) => {
                  const msg = lead.message || '';
                  const parsedSource =
                    lead.source_type ||
                    msg.match(/Source:\s*([^|]+)/i)?.[1]?.trim() ||
                    'website';
                  const parsedForm =
                    lead.form_name || msg.match(/Form:\s*([^|]+)/i)?.[1]?.trim() || '';
                  const parsedBlog =
                    lead.source_blog_title || msg.match(/Blog:\s*([^|]+)/i)?.[1]?.trim() || '';
                  const parsedRef =
                    lead.ref_id || msg.match(/Ref:\s*([^|]+)/i)?.[1]?.trim() || '';
                  return (
                  <tr key={lead.id ?? idx} className="hover:bg-neutral-50/70">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-neutral-950">{lead.name}</div>
                      {parsedRef && (
                        <div className="text-[11px] font-mono text-neutral-500">{parsedRef}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <div className="font-medium text-neutral-900">{lead.phone}</div>
                      <div className="text-neutral-500">{lead.email}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-neutral-800 max-w-xs">
                      <div className="line-clamp-2">{lead.course}</div>
                      {(lead.university_name || lead.website_source) && (
                        <div className="text-[11px] text-[#D95212] mt-0.5">
                          {lead.university_name || lead.website_source}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-neutral-600 max-w-xs">
                      <div className="font-medium text-neutral-800">
                        {parsedSource}
                        {parsedForm ? ` · ${parsedForm}` : ''}
                      </div>
                      {parsedBlog ? (
                        <div className="text-[11px] text-neutral-500 line-clamp-1">
                          Blog: {parsedBlog}
                        </div>
                      ) : msg ? (
                        <div className="text-[11px] text-neutral-500 line-clamp-1" title={msg}>
                          {msg}
                        </div>
                      ) : null}
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={(lead.status as string) || 'new'}
                        onChange={(e) => handleStatusChange(lead.id, e.target.value as LeadStatus)}
                        className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-neutral-200 bg-white"
                      >
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="qualified">Qualified</option>
                        <option value="enrolled">Enrolled</option>
                        <option value="archived">Archived</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-neutral-500 whitespace-nowrap">
                      {formatReadableDate(lead.created_at)}
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
