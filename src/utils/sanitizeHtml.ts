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
  'style',
  'data-cms-block',
  'data-cta-text',
  'data-form-headline',
  'data-form-subtext',
  'loading',
];

let hooksRegistered = false;

function ensurePurifyHooks(): void {
  if (hooksRegistered || typeof window === 'undefined') return;
  hooksRegistered = true;

  // Strip copied foreign inline colors, fonts, backgrounds & sizes — keep only safe alignment & soft highlight
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node instanceof Element) {
      node.removeAttribute('class');
      node.removeAttribute('color');
      node.removeAttribute('bgcolor');
      node.removeAttribute('face');

      if (node.hasAttribute('style')) {
        const rawStyle = node.getAttribute('style') || '';
        const safeDecls: string[] = [];

        for (const decl of rawStyle.split(';')) {
          const idx = decl.indexOf(':');
          if (idx === -1) continue;
          const prop = decl.slice(0, idx).trim().toLowerCase();
          const val = decl.slice(idx + 1).trim();

          if (
            prop === 'text-align' &&
            /^(left|center|right|justify)$/i.test(val)
          ) {
            safeDecls.push(`text-align: ${val.toLowerCase()}`);
          } else if (
            prop === 'background-color' &&
            /^(#fef3c7|rgb\(\s*254\s*,\s*243\s*,\s*199\s*\))$/i.test(val)
          ) {
            safeDecls.push('background-color: #FEF3C7');
          }
        }

        if (safeDecls.length > 0) {
          node.setAttribute('style', safeDecls.join('; '));
        } else {
          node.removeAttribute('style');
        }
      }
    }
  });
}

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
  ensurePurifyHooks();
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
