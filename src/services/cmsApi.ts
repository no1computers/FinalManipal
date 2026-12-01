import type {
  AdminUserPublic,
  BlogAuthor,
  BlogCategory,
  BlogPost,
  CmsSettings,
  LeadRecord,
  MediaAsset,
} from '../types/cms';

const AUTH_TOKEN_STORAGE_KEY = 'om_cms_auth_token';

function readStoredAuthToken(): string | null {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors in restricted frames
  }
  return null;
}

let inMemoryAuthToken: string | null = readStoredAuthToken();

export function setInMemoryAuthToken(token: string | null): void {
  inMemoryAuthToken = token;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      if (token) {
        window.sessionStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
      } else {
        window.sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
      }
    }
  } catch {
    // Ignore storage access errors in restricted frames
  }
}

export function getInMemoryAuthToken(): string | null {
  if (!inMemoryAuthToken) {
    inMemoryAuthToken = readStoredAuthToken();
  }
  return inMemoryAuthToken;
}

async function requestJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('X-Requested-With')) {
    headers.set('X-Requested-With', 'XMLHttpRequest');
  }
  if (!headers.has('Content-Type') && init.body && typeof init.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryAuthToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${inMemoryAuthToken}`);
  }

  const res = await fetch(url, {
    ...init,
    headers,
    credentials: 'include',
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    const message =
      (data && typeof data.error === 'string' && data.error) ||
      `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

// Auth
export const authApi = {
  status: () => requestJson<{ hasAdmin: boolean; universityName: string }>('/api/auth/status'),
  me: () => requestJson<{ user: AdminUserPublic }>('/api/auth/me'),
  setupFirstAdmin: (payload: { name: string; email: string; password: string }) =>
    requestJson<{ token: string; user: AdminUserPublic; recoveryCode: string }>('/api/auth/setup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    requestJson<{ token: string; user: AdminUserPublic }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: () => requestJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  resetPassword: (payload: { email: string; recoveryCode: string; newPassword: string }) =>
    requestJson<{ ok: boolean; newRecoveryCode: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    requestJson<{ ok: boolean }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

// Public Blog & Settings
export const publicCmsApi = {
  getSettings: () => requestJson<{ settings: CmsSettings }>('/api/public/settings'),
  getCategories: () =>
    requestJson<{ categories: Array<BlogCategory & { publishedCount: number }> }>(
      '/api/public/categories'
    ),
  getBlogs: (params?: { category?: string; search?: string; page?: number; limit?: number }) => {
    const sp = new URLSearchParams();
    if (params?.category) sp.set('category', params.category);
    if (params?.search) sp.set('search', params.search);
    if (params?.page) sp.set('page', String(params.page));
    if (params?.limit) sp.set('limit', String(params.limit));
    const qs = sp.toString();
    return requestJson<{
      blogs: BlogPost[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    }>(`/api/public/blogs${qs ? `?${qs}` : ''}`);
  },
  getBlogBySlug: (slug: string) =>
    requestJson<{ blog: BlogPost; related: BlogPost[] }>(
      `/api/public/blogs/${encodeURIComponent(slug)}`
    ),
};

// Protected Admin CMS API
export interface AdminStats {
  totalBlogs: number;
  publishedBlogs: number;
  draftBlogs: number;
  pendingBlogs: number;
  scheduledBlogs: number;
  categoriesCount: number;
  authorsCount: number;
  mediaCount: number;
  leadsCount: number | null;
}

export const adminCmsApi = {
  getStats: () => requestJson<{ stats: AdminStats }>('/api/admin/stats'),

  getBlogs: (params?: { status?: string; categoryId?: string; search?: string }) => {
    const sp = new URLSearchParams();
    if (params?.status) sp.set('status', params.status);
    if (params?.categoryId) sp.set('categoryId', params.categoryId);
    if (params?.search) sp.set('search', params.search);
    const qs = sp.toString();
    return requestJson<{ blogs: BlogPost[] }>(`/api/admin/blogs${qs ? `?${qs}` : ''}`);
  },
  getBlog: (id: string) => requestJson<{ blog: BlogPost }>(`/api/admin/blogs/${encodeURIComponent(id)}`),
  createBlog: (payload: Record<string, unknown>) =>
    requestJson<{ blog: BlogPost }>('/api/admin/blogs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateBlog: (id: string, payload: Record<string, unknown>) =>
    requestJson<{ blog: BlogPost }>(`/api/admin/blogs/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  updateBlogStatus: (id: string, status: string, scheduledAt?: string | null) =>
    requestJson<{ blog: BlogPost }>(`/api/admin/blogs/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, scheduledAt }),
    }),
  duplicateBlog: (id: string) =>
    requestJson<{ blog: BlogPost }>(`/api/admin/blogs/${encodeURIComponent(id)}/duplicate`, {
      method: 'POST',
    }),
  deleteBlog: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/admin/blogs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  getCategories: () => requestJson<{ categories: BlogCategory[] }>('/api/admin/categories'),
  createCategory: (payload: { name: string; slug?: string; description: string }) =>
    requestJson<{ category: BlogCategory }>('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateCategory: (id: string, payload: { name: string; slug: string; description: string }) =>
    requestJson<{ category: BlogCategory }>(`/api/admin/categories/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteCategory: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/admin/categories/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  getAuthors: () => requestJson<{ authors: BlogAuthor[] }>('/api/admin/authors'),
  createAuthor: (payload: { name: string; role: string; bio: string; avatarUrl: string; email: string }) =>
    requestJson<{ author: BlogAuthor }>('/api/admin/authors', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateAuthor: (
    id: string,
    payload: { name: string; role: string; bio: string; avatarUrl: string; email: string }
  ) =>
    requestJson<{ author: BlogAuthor }>(`/api/admin/authors/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteAuthor: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/admin/authors/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  getMedia: () => requestJson<{ media: MediaAsset[] }>('/api/admin/media'),
  uploadMedia: (payload: { filename: string; dataUrl: string; alt: string; title: string }) =>
    requestJson<{ asset: MediaAsset }>('/api/admin/media', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteMedia: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/admin/media/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  getSettings: () => requestJson<{ settings: CmsSettings }>('/api/admin/settings'),
  updateSettings: (payload: Partial<CmsSettings>) =>
    requestJson<{ settings: CmsSettings }>('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getTeam: () => requestJson<{ admins: AdminUserPublic[] }>('/api/admin/team'),
  createTeamMember: (payload: { name: string; email: string; password: string; role: 'editor' | 'author' }) =>
    requestJson<{ admin: AdminUserPublic }>('/api/admin/team', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getSupabaseStatus: () =>
    requestJson<{
      supabaseUrl: string;
      hasServiceRole: boolean;
      leadsReadable: boolean;
      extendedColumnsPresent: boolean;
      diagnosticMessage: string;
    }>('/api/admin/supabase-status'),

  getLeads: (params?: { search?: string; sourceType?: string; status?: string }) => {
    const sp = new URLSearchParams();
    if (params?.search) sp.set('search', params.search);
    if (params?.sourceType) sp.set('sourceType', params.sourceType);
    if (params?.status) sp.set('status', params.status);
    const qs = sp.toString();
    return requestJson<{ leads: LeadRecord[] }>(`/api/admin/leads${qs ? `?${qs}` : ''}`);
  },
  updateLeadStatus: (id: string | number, status: string) =>
    requestJson<{ ok: boolean }>(`/api/admin/leads/${encodeURIComponent(String(id))}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  downloadLeadsCsv: async () => {
    const headers = new Headers();
    if (inMemoryAuthToken) {
      headers.set('Authorization', `Bearer ${inMemoryAuthToken}`);
    }
    const res = await fetch('/api/admin/leads/export', { headers, credentials: 'include' });
    if (!res.ok) throw new Error('Unable to export CSV.');
    return res.blob();
  },
};
