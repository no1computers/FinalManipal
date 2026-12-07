const BLOCKED_TAG_BLOCKS = [
  /<script\b[^>]*>[\s\S]*?<\/script>/gi,
  /<style\b[^>]*>[\s\S]*?<\/style>/gi,
  /<iframe\b[^>]*>[\s\S]*?<\/iframe>/gi,
  /<object\b[^>]*>[\s\S]*?<\/object>/gi,
  /<embed\b[^>]*>/gi,
  /<form\b[^>]*>[\s\S]*?<\/form>/gi,
  /<svg\b[^>]*>[\s\S]*?<\/svg>/gi,
  /<math\b[^>]*>[\s\S]*?<\/math>/gi,
  /<template\b[^>]*>[\s\S]*?<\/template>/gi,
  /<textarea\b[^>]*>[\s\S]*?<\/textarea>/gi,
  /<xmp\b[^>]*>[\s\S]*?<\/xmp>/gi,
  /<(?:base|meta|link)\b[^>]*>/gi,
];

function filterSafeCssDeclarations(rawStyle: string): string {
  const safe: string[] = [];
  for (const decl of rawStyle.split(';')) {
    const idx = decl.indexOf(':');
    if (idx === -1) continue;
    const prop = decl.slice(0, idx).trim().toLowerCase();
    const val = decl.slice(idx + 1).trim();
    if (prop === 'text-align' && /^(left|center|right|justify)$/i.test(val)) {
      safe.push(`text-align: ${val.toLowerCase()}`);
    } else if (
      prop === 'background-color' &&
      /^(#fef3c7|rgb\(\s*254\s*,\s*243\s*,\s*199\s*\))$/i.test(val)
    ) {
      safe.push('background-color: #FEF3C7');
    }
  }
  return safe.join('; ');
}

export function sanitizeServerHtml(html: string): string {
  if (!html) return '';
  let clean = String(html).replace(/<!--OM_CMS_META:[A-Za-z0-9+/=]+-->/g, '');

  for (const pattern of BLOCKED_TAG_BLOCKS) {
    clean = clean.replace(pattern, '');
  }

  // Unwrap legacy <font> tags so copied text never retains hardcoded color/face/size
  clean = clean.replace(/<\/?font\b[^>]*>/gi, '');

  // Strip inline event handlers, dangerous attributes, and foreign CSS classes
  clean = clean.replace(
    /\s+(?:on[a-z]+|formaction|srcdoc|class|color|bgcolor|face)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi,
    ''
  );

  // Filter inline style attributes to remove foreign text colors/fonts/backgrounds
  clean = clean.replace(
    /\s+style\s*=\s*(?:"([^"]*)"|'([^']*)')/gi,
    (_full, dbl: string | undefined, sgl: string | undefined) => {
      const safe = filterSafeCssDeclarations(dbl ?? sgl ?? '');
      return safe ? ` style="${safe}"` : '';
    }
  );

  // Neutralize javascript:/vbscript:/data:/protocol-relative URIs in href/src/xlink:href
  clean = clean.replace(
    /\b(href|src|xlink:href)\s*=\s*(["'])\s*(?:javascript|vbscript|data)\s*:[\s\S]*?\2/gi,
    '$1="#"'
  );
  clean = clean.replace(
    /\b(href|src|xlink:href)\s*=\s*(?:javascript|vbscript|data)\s*:[^\s>]+/gi,
    '$1="#"'
  );

  return clean.trim();
}

export function isSafeUrlOrPath(rawUrl: string): boolean {
  const trimmed = String(rawUrl ?? '').trim();
  if (!trimmed) return true;
  if (/^\/(?![/\\])/.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function sanitizePlainText(input: unknown, maxLen = 500): string {
  return String(input ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/<[^>]*>/g, '')
    .trim()
    .slice(0, maxLen);
}
