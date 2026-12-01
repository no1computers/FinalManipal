import { createClient } from '@supabase/supabase-js';

function normalizeSupabaseProjectUrl(raw: string | undefined, fallback: string): string {
  const val = (raw || '').trim();
  if (!val) return fallback;
  const dashboardMatch = val.match(/supabase\.com\/dashboard\/project\/([a-z0-9]+)/i);
  if (dashboardMatch) {
    return `https://${dashboardMatch[1]}.supabase.co`;
  }
  return val.replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '') || fallback;
}

const DEFAULT_SUPABASE_PROJECT = 'https://alczjjbvtiepelkttarr.supabase.co';

export const SUPABASE_PROJECT_URL = normalizeSupabaseProjectUrl(
  import.meta.env.VITE_SUPABASE_URL || import.meta.env.VITE_SUPABASE_API_URL,
  DEFAULT_SUPABASE_PROJECT
);

export const SUPABASE_API_URL = `${SUPABASE_PROJECT_URL}/rest/v1/`;

export const SUPABASE_API_KEY =
  import.meta.env.VITE_SUPABASE_API_KEY?.trim() ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ||
  'sb_publishable_CMtwh5gv9WGvOSKlpUylcg_jlr52Rn9';

export const SUPABASE_TABLE_NAME =
  import.meta.env.VITE_SUPABASE_TABLE_NAME?.trim() || 'leads';

export const SUPABASE_PUBLISHABLE_KEY = SUPABASE_API_KEY;

export const supabase = createClient(SUPABASE_PROJECT_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});
