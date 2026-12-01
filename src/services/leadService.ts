import { SUPABASE_TABLE_NAME, supabase } from '../lib/supabase';
import type { LeadRecord, LeadSourceType } from '../types/cms';
import { generateManipalRefId } from '../utils/enquiryNotify';

export const WEBSITE_UNIVERSITY_NAME = 'Online Manipal';
export const WEBSITE_UNIVERSITY_SLUG = 'online-manipal';

export interface SubmitLeadInput {
  name: string;
  email: string;
  phone: string;
  course: string;
  institution?: string;
  sourceType?: LeadSourceType;
  sourcePage?: string;
  sourceBlogTitle?: string;
  sourceBlogSlug?: string;
  formName?: string;
}

export interface SubmitLeadResult {
  ok: boolean;
  refId: string;
  persistedToSupabase: boolean;
  usedFallbackColumns: boolean;
  error?: string;
}

const RECENT_SUBMISSIONS = new Map<string, number>();
const DUPLICATE_WINDOW_MS = 15_000;

function isMissingColumnError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  const msg = (err.message || '').toLowerCase();
  return (
    err.code === 'PGRST204' ||
    err.code === '42703' ||
    msg.includes('could not find') ||
    msg.includes('column')
  );
}

export async function submitAdmissionLead(input: SubmitLeadInput): Promise<SubmitLeadResult> {
  const cleanName = input.name.trim();
  const cleanEmail = input.email.trim().toLowerCase();
  const cleanPhone = input.phone.trim();
  const cleanCourse = input.course.trim();
  const refId = generateManipalRefId('OMU');

  if (cleanName.length < 2) {
    return {
      ok: false,
      refId,
      persistedToSupabase: false,
      usedFallbackColumns: false,
      error: 'Please enter your full name.',
    };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return {
      ok: false,
      refId,
      persistedToSupabase: false,
      usedFallbackColumns: false,
      error: 'Please enter a valid email address.',
    };
  }
  const phoneDigits = cleanPhone.replace(/\D/g, '');
  if (phoneDigits.length < 10) {
    return {
      ok: false,
      refId,
      persistedToSupabase: false,
      usedFallbackColumns: false,
      error: 'Please enter a valid 10-digit mobile number.',
    };
  }
  if (!cleanCourse) {
    return {
      ok: false,
      refId,
      persistedToSupabase: false,
      usedFallbackColumns: false,
      error: 'Please select a program.',
    };
  }

  const dedupeKey = `${cleanEmail}|${phoneDigits.slice(-10)}|${cleanCourse}`;
  const lastSentAt = RECENT_SUBMISSIONS.get(dedupeKey);
  if (lastSentAt && Date.now() - lastSentAt < DUPLICATE_WINDOW_MS) {
    return {
      ok: false,
      refId,
      persistedToSupabase: false,
      usedFallbackColumns: false,
      error: 'Your enquiry was just submitted. Please wait a few seconds before submitting again.',
    };
  }

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
  const currentPath = typeof window !== 'undefined' ? window.location.pathname : '/';
  const sourceType: LeadSourceType =
    input.sourceType ??
    (currentPath.startsWith('/blogs') ? 'blog' : 'website');
  const sourcePage = input.sourcePage || currentPath || '/';
  const formName = input.formName || 'admission_enquiry_form';
  const courseWithContext = input.institution
    ? `${cleanCourse} (${input.institution})`
    : cleanCourse;

  const contextSummary = [
    `University: ${WEBSITE_UNIVERSITY_NAME}`,
    `Source: ${sourceType}`,
    `Page: ${sourcePage}`,
    `Form: ${formName}`,
    input.sourceBlogTitle ? `Blog: ${input.sourceBlogTitle}` : null,
    `Ref: ${refId}`,
  ]
    .filter(Boolean)
    .join(' | ');

  const fullPayload: LeadRecord = {
    ref_id: refId,
    name: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    course: courseWithContext,
    website_source: 'manipal',
    message: contextSummary,
    university_name: WEBSITE_UNIVERSITY_NAME,
    university_slug: WEBSITE_UNIVERSITY_SLUG,
    source_type: sourceType,
    source_page: sourcePage,
    source_url: currentUrl,
    source_blog_title: input.sourceBlogTitle || null,
    source_blog_slug: input.sourceBlogSlug || null,
    form_name: formName,
    status: 'new',
  };

  // Attempt 1: Full centralized schema payload
  const { error: fullErr } = await supabase.from(SUPABASE_TABLE_NAME).insert([fullPayload]);

  if (!fullErr) {
    RECENT_SUBMISSIONS.set(dedupeKey, Date.now());
    return {
      ok: true,
      refId,
      persistedToSupabase: true,
      usedFallbackColumns: false,
    };
  }

  // Attempt 2: Compatible fallback when optional tracking columns haven't been migrated yet
  if (isMissingColumnError(fullErr)) {
    const legacyCompatPayload = {
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      course: courseWithContext,
      website_source: 'manipal',
      message: contextSummary,
    };

    const { error: legacyErr } = await supabase.from(SUPABASE_TABLE_NAME).insert([legacyCompatPayload]);
    if (!legacyErr) {
      RECENT_SUBMISSIONS.set(dedupeKey, Date.now());
      return {
        ok: true,
        refId,
        persistedToSupabase: true,
        usedFallbackColumns: true,
      };
    }

    if (isMissingColumnError(legacyErr)) {
      const corePayload = {
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        course: `${courseWithContext} | [${WEBSITE_UNIVERSITY_NAME}] | src:${sourceType} | ref:${refId}`,
      };
      const { error: coreErr } = await supabase.from(SUPABASE_TABLE_NAME).insert([corePayload]);
      if (!coreErr) {
        RECENT_SUBMISSIONS.set(dedupeKey, Date.now());
        return {
          ok: true,
          refId,
          persistedToSupabase: true,
          usedFallbackColumns: true,
        };
      }
    }

    // Attempt 3: Server proxy (/api/leads) which can use SUPABASE_SERVICE_ROLE_KEY if configured
    try {
      const proxyRes = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fullPayload),
      });
      const proxyData = (await proxyRes.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        usedFallbackColumns?: boolean;
      };
      if (proxyRes.ok && proxyData.ok) {
        RECENT_SUBMISSIONS.set(dedupeKey, Date.now());
        return {
          ok: true,
          refId,
          persistedToSupabase: true,
          usedFallbackColumns: Boolean(proxyData.usedFallbackColumns),
        };
      }
    } catch {
      // Ignore network fallback failure and surface original Supabase error below
    }

    return {
      ok: false,
      refId,
      persistedToSupabase: false,
      usedFallbackColumns: true,
      error: legacyErr.message || 'Unable to save your enquiry right now. Please try again.',
    };
  }

  // Attempt 3 (when fullErr was non-missing-column, e.g. 42501 RLS): Server proxy (/api/leads)
  try {
    const proxyRes = await fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fullPayload),
    });
    const proxyData = (await proxyRes.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
      usedFallbackColumns?: boolean;
    };
    if (proxyRes.ok && proxyData.ok) {
      RECENT_SUBMISSIONS.set(dedupeKey, Date.now());
      return {
        ok: true,
        refId,
        persistedToSupabase: true,
        usedFallbackColumns: Boolean(proxyData.usedFallbackColumns),
      };
    }
  } catch {
    // Ignore proxy failure and surface Supabase error below
  }

  return {
    ok: false,
    refId,
    persistedToSupabase: false,
    usedFallbackColumns: false,
    error: fullErr.message || 'Unable to save your enquiry right now. Please try again.',
  };
}
