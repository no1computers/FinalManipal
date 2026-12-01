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

export function sanitizeServerHtml(html: string): string {
  if (!html) return '';
  let clean = String(html);

  for (const pattern of BLOCKED_TAG_BLOCKS) {
    clean = clean.replace(pattern, '');
  }

  // Strip inline event handlers and dangerous form/frame attributes
  clean = clean.replace(/\s+(?:on[a-z]+|formaction|srcdoc)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');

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
