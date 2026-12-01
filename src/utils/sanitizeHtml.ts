import DOMPurify from 'dompurify';

const ALLOWED_TAGS = [
  'h2',
  'h3',
  'h4',
  'h5',
  'p',
  'br',
  'hr',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'blockquote',
  'ul',
  'ol',
  'li',
  'a',
  'img',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'figure',
  'figcaption',
  'code',
  'pre',
  'div',
  'span',
];

const ALLOWED_ATTR = [
  'href',
  'target',
  'rel',
  'src',
  'alt',
  'title',
  'width',
  'height',
  'id',
  'class',
  'style',
  'data-cms-block',
  'data-cta-text',
  'data-form-headline',
  'data-form-subtext',
  'loading',
];

export function sanitizeSafeUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (/^#[\w\-.:]*$/i.test(trimmed)) return trimmed;
  if (/^\/(?![/\\])/.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'http:' ||
      parsed.protocol === 'https:' ||
      parsed.protocol === 'mailto:' ||
      parsed.protocol === 'tel:'
    ) {
      return trimmed;
    }
  } catch {
    return '';
  }
  return '';
}

export function sanitizeBlogHtml(dirtyHtml: string): string {
  if (!dirtyHtml) return '';
  return DOMPurify.sanitize(dirtyHtml, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ADD_URI_SAFE_ATTR: [
      'data-cms-block',
      'data-cta-text',
      'data-form-headline',
      'data-form-subtext',
      'target',
      'rel',
      'width',
      'height',
      'loading',
    ],
    ALLOW_DATA_ATTR: false,
    FORBID_TAGS: [
      'script',
      'style',
      'iframe',
      'object',
      'embed',
      'form',
      'input',
      'svg',
      'math',
      'base',
      'meta',
      'link',
      'template',
    ],
    FORBID_ATTR: [
      'onerror',
      'onload',
      'onclick',
      'onmouseover',
      'onfocus',
      'formaction',
      'srcdoc',
    ],
    ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto|tel):|(?:\/(?![/\\])|#))/i,
  });
}
