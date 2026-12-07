# Security Summary

During the full-stack security, reliability, and performance audit of the Online Manipal website, Editorial CMS, and Supabase integration, the following protections and hardenings were implemented and verified:

1. **Single-Owner Authentication, Rate Limiting & Session Hygiene**
   - Public registration (`POST /api/auth/setup`) and additional admin creation (`POST /api/admin/team`) remain permanently locked (`403`) so only the designated owner account can authenticate.
   - Sliding-window per-IP rate limiting with automatic expired-bucket pruning protects login/password-reset (`25 req / 15 min`), public lead capture (`15 req / 15 min`), and media uploads (`60 req / 15 min`) against brute-force and quota-flood abuse (`429`).
   - Startup credentials and store parsing are non-blocking and defensive: `readDb()` validates required array structures before use, while cloud credential synchronization uses bounded timeouts so slow upstream responses cannot stall server readiness.

2. **CSRF, Transport & Browser Security Headers**
   - Cookie-authenticated mutations require matching `Origin` (or `Referer` host fallback when `Origin` is omitted) and `X-Requested-With: XMLHttpRequest` (`403` otherwise).
   - Production traffic behind reverse proxies (`NODE_ENV=production`) redirects `http` requests (excluding localhost and `/api/health*` probes) to `https://` (`301`) and sets `Strict-Transport-Security: max-age=31536000; includeSubDomains`.
   - Responses include `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()`, `X-Permitted-Cross-Domain-Policies: none`, `X-Robots-Tag: noindex, nofollow` on `/api/*` and `/admin/*`, and a production `Content-Security-Policy` with `script-src 'self'` and `object-src 'none'` while keeping embedded preview iframe compatibility intact.

3. **HTML Sanitization, TOC Hardening & Binary Upload Verification**
   - Server HTML sanitization (`/server/sanitize.ts`) and DOMPurify (`/src/utils/sanitizeHtml.ts`) strip scriptable tags (`<script>`, `<svg>`, `<math>`, `<template>`, `<iframe>`), event handlers, unquoted unsafe attributes, and foreign paste styling while preserving internal links and conversion blocks (`data-cms-block`).
   - Automatic Table of Contents ID injection (`/src/utils/seoHelpers.ts`) strictly enforces `[a-z0-9-]` IDs prior to attribute interpolation.
   - `POST /api/admin/media` validates MIME extensions, base64 structure, size limits (`<= 5 MB`), `path.resolve` directory confinement under `public/uploads/media`, and binary file signatures (PNG, JPEG, GIF, WEBP magic bytes) to reject spoofed non-image uploads (`400`).

4. **Error Handling, API Proxy Leads & Dependency Hygiene**
   - Async route handlers use centralized error forwarding (`asyncHandler`) and Express error middleware returns clean JSON `400` on malformed JSON, `413` on oversized payloads, and `500` without leaking internal stack traces.
   - Public lead submissions route through `/api/leads` first with Zod validation, plain-text sanitization, and server-side rate limiting, falling back to lazy-loaded direct Supabase inserts only when the API endpoint is unreachable.
   - Unused `@google/genai` dependency was removed and `bun audit` confirmed zero known package vulnerabilities.

---

## PoC Verification

All checks were executed directly against the compiled production server (`NODE_ENV=production PORT=3999 node server.ts`), the running dev server (`http://127.0.0.1:3000`), and static build/audit tooling:

- **Build, Type Check & Dependency Audit**:
  - `npm run build` (`vite build`): **Passed** (homepage critical bundle reduced by deferring `vendor-supabase` ~156 KB gzip off initial load; total initial homepage JS+CSS ~210 KB gzip).
  - `tsc --noEmit` (`npm run lint`): **Passed** (0 TypeScript errors).
  - `bun audit`: **Passed** (`No vulnerabilities found (checked 277 packages)`).

- **Automated Monitor Script (`node scripts/monitor-site.mjs`)**:
  - **16/16 checks passed** against both `http://127.0.0.1:3000` (dev) and `http://127.0.0.1:3999` (production):
    - `/` (`49ms`), `/blogs/` (`9ms`), `/blogs/is-a-degree-from-online-manipal-valid-ugc-naac-and-aicte-facts/` (`8ms`), `/courses/mba-mahe` (`9ms`), `/admin/` (`8ms` with `X-Robots-Tag: noindex, nofollow`).
    - `/api/health` (`4ms`, instant non-blocking startup) and `/api/health/db` (`774ms`, live Supabase reachability verified without leaking credentials).
    - `/api/public/settings`, `/api/public/categories`, `/api/public/blogs`, `/robots.txt`, `/sitemap.xml`, sitemap URLs (`0` broken), and static/featured image assets (`0` broken).

- **Security & Error Handling PoCs (`NODE_ENV=production`)**:
  - `POST /api/auth/setup` -> `403` (owner lock intact).
  - `POST /api/auth/login` with unauthorized email -> `401`.
  - `GET /api/admin/leads` & `GET /api/admin/stats` unauthenticated -> `401`.
  - `GET /api/unknown` -> `404` JSON (`{"error":"API endpoint not found."}`).
  - `POST /api/leads` with malformed JSON (`{broken`) -> `400` JSON (`{"error":"Malformed JSON request body."}`).
  - `POST /api/leads` x16 rapid requests from same IP -> `400` x15 followed by `429` rate limit enforcement on 16th request.
  - `X-Forwarded-Proto: http` on production host -> `301` redirect to `https://`.
  - `X-Forwarded-Proto: https` -> emits `Strict-Transport-Security`, `Content-Security-Policy`, `Permissions-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and omits `X-Frame-Options` (iframe-safe).
