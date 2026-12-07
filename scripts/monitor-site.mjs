#!/usr/bin/env node
/**
 * Daily Automated Website Health, SEO, SSL, Security & Broken-Link Monitor
 * Designed to run locally or in GitHub Actions daily at 8:00 AM IST (02:30 UTC).
 * Does NOT print or persist secrets.
 */
import fs from 'node:fs';
import path from 'node:path';
import tls from 'node:tls';

const DEFAULT_BASE_URL = 'https://manipaladmission.online';
const BASE_URL = (process.env.SITE_URL || process.argv[2] || DEFAULT_BASE_URL).replace(/\/+$/, '');
const MAX_PAGE_MS = Number(process.env.MONITOR_MAX_PAGE_MS || 4500);
const MAX_API_MS = Number(process.env.MONITOR_MAX_API_MS || 3500);
const MIN_SSL_DAYS = Number(process.env.MONITOR_MIN_SSL_DAYS || 14);
const REPORT_JSON_PATH = process.env.MONITOR_REPORT_JSON || '';
const REPORT_MD_PATH = process.env.MONITOR_REPORT_MD || '';

const results = [];

function record(category, name, ok, detail, extra = {}) {
  results.push({ category, name, ok, detail, ...extra });
  const icon = ok ? 'PASS' : 'FAIL';
  console.log(`[${icon}] [${category}] ${name}: ${detail}`);
}

async function timedFetch(url, options = {}) {
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs || 15000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = performance.now();
  try {
    const res = await fetch(url, {
      redirect: options.redirect || 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'OnlineManipal-SiteMonitor/1.0',
        ...(options.headers || {}),
      },
    });
    const text = options.readBody === false ? '' : await res.text();
    const durationMs = Math.round(performance.now() - start);
    return { ok: res.ok, status: res.status, headers: res.headers, text, durationMs, url: res.url };
  } finally {
    clearTimeout(timer);
  }
}

async function checkSslCertificate(targetUrl) {
  let parsed;
  try {
    parsed = new URL(targetUrl);
  } catch {
    record('SSL', 'URL Parse', false, `Invalid URL: ${targetUrl}`);
    return;
  }
  if (parsed.protocol !== 'https:') {
    record('SSL', 'TLS Check', true, `Skipped (non-HTTPS target ${parsed.protocol})`);
    return;
  }

  await new Promise((resolve) => {
    const port = Number(parsed.port) || 443;
    const socket = tls.connect(
      {
        host: parsed.hostname,
        port,
        servername: parsed.hostname,
        timeout: 8000,
      },
      () => {
        try {
          const cert = socket.getPeerCertificate();
          const authorized = socket.authorized;
          const validTo = cert?.valid_to ? new Date(cert.valid_to) : null;
          const daysRemaining = validTo
            ? Math.floor((validTo.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
            : -1;
          const ok = Boolean(authorized && validTo && daysRemaining >= MIN_SSL_DAYS);
          record(
            'SSL',
            'Certificate Validity',
            ok,
            validTo
              ? `authorized=${authorized}, expires=${validTo.toISOString().split('T')[0]} (${daysRemaining}d left)`
              : 'No peer certificate presented',
            { authorized, daysRemaining }
          );
        } catch (err) {
          record('SSL', 'Certificate Validity', false, err instanceof Error ? err.message : 'TLS inspection error');
        } finally {
          socket.end();
          resolve();
        }
      }
    );
    socket.on('timeout', () => {
      record('SSL', 'Certificate Validity', false, 'TLS handshake timed out');
      socket.destroy();
      resolve();
    });
    socket.on('error', (err) => {
      record('SSL', 'Certificate Validity', false, err.message);
      resolve();
    });
  });
}

async function main() {
  const isHttps = BASE_URL.startsWith('https://');
  console.log(`\n=== Online Manipal Daily Website Health Audit (${new Date().toISOString()}) ===`);
  console.log(`Target: ${BASE_URL}\n`);

  await checkSslCertificate(BASE_URL);

  // 1. Critical HTML Routes & Security Headers
  const pages = [
    { path: '/', label: 'Homepage', expectTitle: 'Online Manipal', expectNoindex: false },
    { path: '/blogs/', label: 'Blogs Hub', expectTitle: 'Blogs', expectNoindex: false },
    {
      path: '/blogs/is-a-degree-from-online-manipal-valid-ugc-naac-and-aicte-facts/',
      label: 'Primary UGC Article',
      expectTitle: 'Online Manipal',
      expectNoindex: false,
    },
    { path: '/courses/mba-mahe', label: 'Course Detail (MAHE MBA)', expectTitle: 'MBA', expectNoindex: false },
    { path: '/admin/', label: 'Admin Portal Shell', expectTitle: 'Admin', expectNoindex: true },
  ];

  const collectedAssetUrls = new Set();
  const collectedLinks = new Set();

  for (const page of pages) {
    const fullUrl = `${BASE_URL}${page.path}`;
    try {
      const res = await timedFetch(fullUrl);
      const speedOk = res.durationMs <= MAX_PAGE_MS;
      const hasTitle = !page.expectTitle || res.text.toLowerCase().includes(page.expectTitle.toLowerCase());
      const hasRoot = res.text.includes('id="root"');
      const robotsHeader = (res.headers.get('x-robots-tag') || '').toLowerCase();
      const robotsOk = page.expectNoindex ? robotsHeader.includes('noindex') : true;

      record(
        'Pages',
        page.label,
        res.status === 200 && speedOk && hasTitle && hasRoot && robotsOk,
        `HTTP ${res.status} in ${res.durationMs}ms (limit ${MAX_PAGE_MS}ms), root=${hasRoot}, seo=${hasTitle && robotsOk}`,
        { path: page.path, status: res.status, durationMs: res.durationMs }
      );

      if (page.path === '/') {
        const nosniff = res.headers.get('x-content-type-options') === 'nosniff';
        const referrer = Boolean(res.headers.get('referrer-policy'));
        const perms = Boolean(res.headers.get('permissions-policy'));
        const cspPresent = !isHttps || Boolean(res.headers.get('content-security-policy'));
        const hstsPresent = !isHttps || Boolean(res.headers.get('strict-transport-security'));
        record(
          'Security',
          'HTTP Security Headers',
          nosniff && referrer && perms && cspPresent && hstsPresent,
          `nosniff=${nosniff}, referrer=${referrer}, permissions=${perms}, csp=${cspPresent}, hsts=${hstsPresent}`
        );
      }

      // Extract relative static assets & script/css links from HTML
      for (const m of res.text.matchAll(/(?:src|href)=["'](\/(?:assets|src\/assets)[^"']+)["']/gi)) {
        collectedAssetUrls.add(`${BASE_URL}${m[1]}`);
      }
    } catch (err) {
      record('Pages', page.label, false, err instanceof Error ? err.message : 'Request failed');
    }
  }

  // 2. API & Database Health
  const apiChecks = [
    { path: '/api/health', label: 'API Health', validate: (j) => j?.ok === true },
    { path: '/api/health/db', label: 'Database Health', validate: (j) => j?.ok === true && j?.db?.reachable === true },
    { path: '/api/public/settings', label: 'Public Settings API', validate: (j) => Boolean(j?.settings?.universityName) },
    { path: '/api/public/categories', label: 'Public Categories API', validate: (j) => Array.isArray(j?.categories) && j.categories.length > 0 },
    { path: '/api/public/blogs?limit=12', label: 'Published Blogs API', validate: (j) => Array.isArray(j?.blogs) && j.blogs.length >= 4 },
  ];

  for (const api of apiChecks) {
    try {
      const res = await timedFetch(`${BASE_URL}${api.path}`);
      let parsed = null;
      try {
        parsed = JSON.parse(res.text);
      } catch {
        parsed = null;
      }
      const valid = Boolean(parsed && api.validate(parsed));
      const speedOk = res.durationMs <= MAX_API_MS;
      record(
        'API',
        api.label,
        res.status === 200 && valid && speedOk,
        `HTTP ${res.status} in ${res.durationMs}ms, payloadValid=${valid}`,
        { path: api.path, status: res.status, durationMs: res.durationMs }
      );

      if (api.path.startsWith('/api/public/blogs') && Array.isArray(parsed?.blogs)) {
        for (const b of parsed.blogs.slice(0, 8)) {
          if (b.slug) collectedLinks.add(`${BASE_URL}/blogs/${b.slug}/`);
          if (b.featuredImage && b.featuredImage.startsWith('/')) {
            collectedAssetUrls.add(`${BASE_URL}${b.featuredImage}`);
          }
        }
      }
    } catch (err) {
      record('API', api.label, false, err instanceof Error ? err.message : 'API check failed');
    }
  }

  // Verify unauthorized admin access stays blocked (401)
  try {
    const adminProbe = await timedFetch(`${BASE_URL}/api/admin/stats`);
    record(
      'Security',
      'Admin Auth Guard',
      adminProbe.status === 401,
      `Unauthenticated /api/admin/stats returned HTTP ${adminProbe.status} (expected 401)`
    );
  } catch (err) {
    record('Security', 'Admin Auth Guard', false, err instanceof Error ? err.message : 'Failed');
  }

  // 3. SEO & Crawl Endpoints (sitemap.xml + robots.txt)
  try {
    const robots = await timedFetch(`${BASE_URL}/robots.txt`);
    const sitemap = await timedFetch(`${BASE_URL}/sitemap.xml`);
    const robotsOk =
      robots.status === 200 &&
      robots.text.includes('Disallow: /admin/') &&
      robots.text.includes('Sitemap:');
    const sitemapOk =
      sitemap.status === 200 &&
      sitemap.text.includes('<urlset') &&
      sitemap.text.includes('/blogs/');

    record(
      'SEO',
      'Robots & Sitemap',
      robotsOk && sitemapOk,
      `robots HTTP ${robots.status} (${robotsOk}), sitemap HTTP ${sitemap.status} (${sitemapOk})`
    );

    if (sitemapOk) {
      for (const m of sitemap.text.matchAll(/<loc>([^<]+)<\/loc>/gi)) {
        const loc = m[1].trim();
        if (loc.startsWith(BASE_URL)) {
          collectedLinks.add(loc);
        }
      }
    }
  } catch (err) {
    record('SEO', 'Robots & Sitemap', false, err instanceof Error ? err.message : 'SEO check failed');
  }

  // 4. Broken Link & Asset Sampling (from sitemap & HTML)
  const sampleLinks = [...collectedLinks].slice(0, 15);
  let brokenLinks = 0;
  for (const link of sampleLinks) {
    try {
      const r = await timedFetch(link, { readBody: false });
      if (r.status >= 400) brokenLinks += 1;
    } catch {
      brokenLinks += 1;
    }
  }
  record(
    'Links',
    'Sitemap & Blog URLs',
    brokenLinks === 0 && sampleLinks.length > 0,
    `Checked ${sampleLinks.length} URLs, broken=${brokenLinks}`
  );

  const sampleAssets = [...collectedAssetUrls].slice(0, 15);
  let brokenAssets = 0;
  for (const asset of sampleAssets) {
    try {
      const r = await timedFetch(asset, { readBody: false });
      if (r.status >= 400) brokenAssets += 1;
    } catch {
      brokenAssets += 1;
    }
  }
  record(
    'Assets',
    'Static Assets & Featured Images',
    brokenAssets === 0,
    `Checked ${sampleAssets.length} asset URLs, broken=${brokenAssets}`
  );

  // Summarize & Persist Reports
  const passed = results.filter((r) => r.ok).length;
  const failed = results.filter((r) => !r.ok);
  const summaryLines = [
    `# Daily Website Health Monitor — ${new Date().toISOString()}`,
    `Target: \`${BASE_URL}\``,
    `Result: **${passed}/${results.length} checks passed** (${failed.length} failed)`,
    '',
    '| Category | Check | Status | Details |',
    '|---|---|---|---|',
    ...results.map(
      (r) => `| ${r.category} | ${r.name} | ${r.ok ? 'PASS' : 'FAIL'} | ${String(r.detail).replace(/\|/g, '/')} |`
    ),
  ];
  const mdText = summaryLines.join('\n') + '\n';

  if (REPORT_JSON_PATH) {
    fs.mkdirSync(path.dirname(path.resolve(REPORT_JSON_PATH)), { recursive: true });
    fs.writeFileSync(
      REPORT_JSON_PATH,
      JSON.stringify({ target: BASE_URL, timestamp: new Date().toISOString(), passed, failed: failed.length, results }, null, 2)
    );
  }
  if (REPORT_MD_PATH) {
    fs.mkdirSync(path.dirname(path.resolve(REPORT_MD_PATH)), { recursive: true });
    fs.writeFileSync(REPORT_MD_PATH, mdText);
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, mdText);
  }

  console.log(`\nSummary: ${passed}/${results.length} checks passed, ${failed.length} failed.`);
  if (failed.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('Monitor fatal error:', err instanceof Error ? err.message : err);
  process.exit(1);
});
