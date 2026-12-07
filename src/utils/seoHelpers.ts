import type { SeoAnalysis, SeoCheckItem, TocItem } from '../types/cms.ts';

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

export function isValidSlug(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}

export function stripHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

export function countWords(html: string): number {
  const plain = stripHtml(html);
  if (!plain) return 0;
  return plain.split(/\s+/).filter(Boolean).length;
}

export function estimateReadingTimeMinutes(html: string): number {
  const words = countWords(html);
  return Math.max(1, Math.ceil(words / 200));
}

export function extractTocAndInjectHeadingIds(html: string): {
  htmlWithIds: string;
  toc: TocItem[];
} {
  const toc: TocItem[] = [];
  const usedIds = new Map<string, number>();

  const htmlWithIds = html.replace(
    /<h([234])([^>]*)>([\s\S]*?)<\/h\1>/gi,
    (fullMatch, levelStr: string, attrs: string, innerHtml: string) => {
      const level = Number(levelStr) as 2 | 3 | 4;
      const text = stripHtml(innerHtml);
      if (!text) return fullMatch;

      const existingIdMatch = attrs.match(/\bid=["']([^"']+)["']/i);
      let baseId = existingIdMatch ? slugify(existingIdMatch[1]) : slugify(text);
      if (!baseId) baseId = `section-${toc.length + 1}`;

      const count = usedIds.get(baseId) ?? 0;
      usedIds.set(baseId, count + 1);
      const rawId = count === 0 ? baseId : `${baseId}-${count + 1}`;
      const uniqueId = rawId.replace(/[^a-z0-9-]/g, '') || `section-${toc.length + 1}`;

      toc.push({ id: uniqueId, text, level });

      const cleanedAttrs = attrs.replace(/\s*\bid=["'][^"']*["']/gi, '');
      return `<h${level}${cleanedAttrs} id="${uniqueId}">${innerHtml}</h${level}>`;
    }
  );

  return { htmlWithIds, toc };
}

const SEO_STOP_WORDS = new Set([
  'a',
  'an',
  'and',
  'are',
  'as',
  'at',
  'be',
  'by',
  'for',
  'from',
  'how',
  'in',
  'is',
  'it',
  'of',
  'on',
  'or',
  'the',
  'to',
  'what',
  'when',
  'where',
  'which',
  'who',
  'why',
  'with',
]);

function extractSignificantTokens(phrase: string): string[] {
  return phrase
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2 && !SEO_STOP_WORDS.has(w));
}

function matchesAnyKeyword(haystack: string, keywords: string[]): boolean {
  if (keywords.length === 0) return false;
  const normalized = haystack.toLowerCase();
  const normalizedWords = normalized.replace(/[^a-z0-9\s]+/g, ' ');

  return keywords.some((kw) => {
    if (!kw) return false;
    if (normalized.includes(kw)) return true;
    const tokens = extractSignificantTokens(kw);
    if (tokens.length === 0) return false;
    const matchedCount = tokens.filter((t) => normalizedWords.includes(t)).length;
    const required = tokens.length <= 2 ? tokens.length : Math.ceil(tokens.length * 0.75);
    return matchedCount >= required;
  });
}

function matchesSlugWithKeywords(slug: string, keywords: string[]): boolean {
  if (!isValidSlug(slug)) return false;
  if (keywords.length === 0) return true;
  const slugLower = slug.toLowerCase();

  return keywords.some((kw) => {
    const kwSlug = slugify(kw);
    if (kwSlug && slugLower.includes(kwSlug)) return true;
    const tokens = extractSignificantTokens(kw);
    if (tokens.length === 0) return false;
    const matchedCount = tokens.filter((t) => slugLower.includes(t)).length;
    const required = tokens.length <= 2 ? tokens.length : Math.ceil(tokens.length * 0.75);
    return matchedCount >= required;
  });
}

export function analyzeBlogSeo(params: {
  title: string;
  slug: string;
  metaTitle: string;
  metaDescription: string;
  focusKeyword: string;
  contentHtml: string;
  featuredImage: string;
  featuredImageAlt: string;
  faqCount: number;
}): SeoAnalysis {
  const keywords = params.focusKeyword
    .split(/[,;\n]+/)
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean);
  const primaryKw = keywords[0] || '';
  const hasKeywords = keywords.length > 0;
  const keywordDisplay =
    keywords.length > 1
      ? `"${primaryKw}" (+${keywords.length - 1} more)`
      : primaryKw
        ? `"${primaryKw}"`
        : '';

  const effectiveMetaTitle = (params.metaTitle || params.title).trim();
  const metaDesc = params.metaDescription.trim();
  const plain = stripHtml(params.contentHtml).toLowerCase();
  const wordCount = countWords(params.contentHtml);
  const readingTimeMinutes = Math.max(1, Math.ceil(wordCount / 200));

  const introParagraphs = [...params.contentHtml.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
    .slice(0, 3)
    .map((m) => stripHtml(m[1]).toLowerCase())
    .join(' ');
  const introHaystack = introParagraphs || plain.slice(0, 400);

  const headingMatches = [...params.contentHtml.matchAll(/<h[234][^>]*>([\s\S]*?)<\/h[234]>/gi)].map((m) =>
    stripHtml(m[1]).toLowerCase()
  );
  const hasLinks = /<a\s+[^>]*href=/i.test(params.contentHtml);

  const titleMatch =
    hasKeywords &&
    (matchesAnyKeyword(params.title, keywords) || matchesAnyKeyword(effectiveMetaTitle, keywords));
  const slugValid = isValidSlug(params.slug);
  const slugKwMatch = matchesSlugWithKeywords(params.slug, keywords);
  const metaKwMatch = hasKeywords && matchesAnyKeyword(metaDesc, keywords);
  const introKwMatch = hasKeywords && matchesAnyKeyword(introHaystack, keywords);
  const headingsText = headingMatches.join(' ');
  const headingKwMatch = hasKeywords && matchesAnyKeyword(headingsText, keywords);

  const checks: SeoCheckItem[] = [
    {
      id: 'meta-title-len',
      label: 'Meta title length (45–65 chars)',
      passed: effectiveMetaTitle.length >= 45 && effectiveMetaTitle.length <= 65,
      detail: `${effectiveMetaTitle.length} chars (recommended 50–60)`,
      points: effectiveMetaTitle.length >= 45 && effectiveMetaTitle.length <= 65 ? 12 : effectiveMetaTitle.length >= 30 ? 6 : 0,
      maxPoints: 12,
    },
    {
      id: 'meta-desc-len',
      label: 'Meta description length (120–165 chars)',
      passed: metaDesc.length >= 120 && metaDesc.length <= 165,
      detail: `${metaDesc.length} chars (recommended 140–160)`,
      points: metaDesc.length >= 120 && metaDesc.length <= 165 ? 12 : metaDesc.length >= 70 ? 6 : 0,
      maxPoints: 12,
    },
    {
      id: 'keyword-title',
      label: 'Focus keyword in Title / Meta Title',
      passed: titleMatch,
      detail: hasKeywords ? `Primary: ${keywordDisplay}` : 'Set a focus keyword to evaluate',
      points: titleMatch ? 14 : 0,
      maxPoints: 14,
    },
    {
      id: 'keyword-slug',
      label: 'Clean URL slug & keyword match',
      passed: slugValid && (!hasKeywords || slugKwMatch),
      detail: params.slug ? `/blogs/${params.slug}/` : 'Missing slug',
      points: slugValid ? (hasKeywords && slugKwMatch ? 12 : 7) : 0,
      maxPoints: 12,
    },
    {
      id: 'keyword-intro',
      label: 'Focus keyword in Meta Description & Intro',
      passed: hasKeywords && metaKwMatch && introKwMatch,
      detail: hasKeywords
        ? metaKwMatch && introKwMatch
          ? 'Found in meta description and opening paragraphs'
          : !metaKwMatch && !introKwMatch
            ? 'Include primary keyword in Meta Description and opening paragraph'
            : !metaKwMatch
              ? 'Include primary keyword in Meta Description'
              : 'Include primary keyword in opening paragraph'
        : 'Add focus keyword',
      points:
        hasKeywords && metaKwMatch && introKwMatch
          ? 12
          : hasKeywords && (metaKwMatch || introKwMatch)
            ? 6
            : 0,
      maxPoints: 12,
    },
    {
      id: 'headings-structure',
      label: 'Structured H2 / H3 headings (Table of Contents)',
      passed: headingMatches.length >= 2,
      detail: `${headingMatches.length} section heading(s) found${
        headingMatches.length >= 2 && hasKeywords && headingKwMatch ? ' · keyword aligned' : ''
      }`,
      points: headingMatches.length >= 2 ? (headingKwMatch || !hasKeywords ? 12 : 10) : 0,
      maxPoints: 12,
    },
    {
      id: 'word-count',
      label: 'Comprehensive article depth (500+ words)',
      passed: wordCount >= 500,
      detail: `${wordCount} words (~${readingTimeMinutes} min read)`,
      points: wordCount >= 500 ? 10 : wordCount >= 250 ? 6 : wordCount >= 100 ? 3 : 0,
      maxPoints: 10,
    },
    {
      id: 'featured-image-alt',
      label: 'Featured image with descriptive Alt text',
      passed: Boolean(params.featuredImage.trim()) && params.featuredImageAlt.trim().length >= 8,
      detail: params.featuredImageAlt.trim() ? 'Image & alt attribute configured' : 'Add featured image and alt text',
      points: params.featuredImage.trim() && params.featuredImageAlt.trim().length >= 8 ? 8 : params.featuredImage.trim() ? 4 : 0,
      maxPoints: 8,
    },
    {
      id: 'links-and-faqs',
      label: 'Internal links & FAQ schema items',
      passed: hasLinks && params.faqCount >= 2,
      detail: `${params.faqCount} FAQ item(s) · ${hasLinks ? 'Links included' : 'Add internal links'}`,
      points: (hasLinks ? 4 : 0) + (params.faqCount >= 2 ? 4 : params.faqCount === 1 ? 2 : 0),
      maxPoints: 8,
    },
  ];

  const score = checks.reduce((sum, item) => sum + item.points, 0);

  return {
    score: Math.min(100, Math.round(score)),
    wordCount,
    readingTimeMinutes,
    checks,
  };
}

export function formatReadableDate(iso: string | null | undefined): string {
  if (!iso) return 'Draft';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function decodeHtmlAttr(value: string): string {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

export interface BlogContentSegment {
  type: 'html' | 'cta' | 'form';
  rawTag?: string;
  html?: string;
  ctaText?: string;
  formHeadline?: string;
  formSubtext?: string;
  hasCustomSubtext?: boolean;
}

export function splitBlogContentSegments(html: string): BlogContentSegment[] {
  if (!html) return [];
  const tokenRegex = /(<div\b[^>]*data-cms-block=["'](apply-cta|lead-form)["'][^>]*>(?:\s|<br\s*\/?>)*<\/div>)/gi;
  const parts = html.split(tokenRegex);
  const segments: BlogContentSegment[] = [];

  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    if (!part) continue;
    if (/data-cms-block=["']apply-cta["']/i.test(part)) {
      const textMatch = part.match(/data-cta-text=["']([^"']*)["']/i);
      segments.push({
        type: 'cta',
        rawTag: part,
        ctaText: textMatch?.[1] ? decodeHtmlAttr(textMatch[1]) : undefined,
      });
      i += 1;
    } else if (/data-cms-block=["']lead-form["']/i.test(part)) {
      const headlineMatch = part.match(/data-form-headline=["']([^"']*)["']/i);
      const subtextMatch = part.match(/data-form-subtext=["']([^"']*)["']/i);
      const ctaMatch = part.match(/data-cta-text=["']([^"']*)["']/i);
      segments.push({
        type: 'form',
        rawTag: part,
        formHeadline: headlineMatch?.[1] ? decodeHtmlAttr(headlineMatch[1]) : undefined,
        formSubtext: subtextMatch ? decodeHtmlAttr(subtextMatch[1]) : undefined,
        hasCustomSubtext: Boolean(subtextMatch),
        ctaText: ctaMatch?.[1] ? decodeHtmlAttr(ctaMatch[1]) : undefined,
      });
      i += 1;
    } else if (part === 'apply-cta' || part === 'lead-form') {
      continue;
    } else {
      segments.push({ type: 'html', html: part });
    }
  }

  return segments;
}

