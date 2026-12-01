# Security Summary

During the final pre-launch audit of the Online Manipal website, Blog CMS, and centralized Supabase leads integration, the following security, data-integrity, and functional issues were identified and resolved:

1. **Cross-Site Request Forgery (CSRF) Protection on Cookie Sessions**
   - Cookie-authenticated state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) on `/api/auth/logout`, `/api/auth/change-password`, and `/api/admin/*` now enforce strict same-origin `Origin` checks and require the `X-Requested-With: XMLHttpRequest` header (`403` otherwise).

2. **URL Scheme Validation Across CMS Entities**
   - Blog media/SEO fields (`featuredImage`, `canonicalUrl`, `ogImage`), author avatars (`avatarUrl`), CMS settings (`defaultCanonicalBase`, `defaultOgImage`), and Rich Text Editor links/images validate protocols against `https://`, `http://`, or safe site-relative paths (`/path`, `#anchor`), rejecting dangerous `javascript:` or `data:` URLs (`400`).

3. **Defense-in-Depth HTML Sanitization & Embedded CMS Block Preservation**
   - Server HTML sanitization (`/server/sanitize.ts`) and client DOMPurify configuration (`/src/utils/sanitizeHtml.ts`) were hardened to strip `<svg>`, `<math>`, `<template>`, `<textarea>`, `<xmp>`, `<base>`, `<meta>`, `<link>`, `formaction`, `srcdoc`, and unquoted scriptable URI attributes while explicitly preserving safe internal anchor links (`/#courses`, `/blogs/...`) and inline blog conversion blocks (`data-cms-block`, `data-cta-text`).

4. **Authentication, Role Enforcement & Scheduled Publishing Controls**
   - Initial Super Admin registration permanently locks after the first account is created (`403`).
   - Author-role accounts attempting to publish or schedule posts are automatically downgraded to `pending_review`, and destructive delete actions are restricted to `super_admin` and `editor` roles (`403`).
   - Scheduled posts require a valid ISO timestamp (`400`), remain `noindex,nofollow` until due, and transition to `index,follow` upon auto-promotion.
   - `/admin/*` and `/api/*` emit `X-Robots-Tag: noindex, nofollow`, and all responses set `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin`.

5. **Lead Data Accuracy & Supabase Connection Hardening**
   - Replaced synthetic placeholder email generation in the floating quick chat widget with explicit email capture and validation so only genuine student leads reach Supabase.
   - Normalized Supabase project URLs across client (`/src/lib/supabase.ts`) and server (`/server.ts`) so pasted `supabase.com/dashboard/project/<ref>` URLs resolve cleanly to `https://<ref>.supabase.co`.
   - Added `website_source: 'manipal'` and formatted context `message` payloads across both full and schema-compatible fallback inserts in `/src/services/leadService.ts` and `/server.ts`, resolving the `NOT NULL` constraint (`website_source`) on the live `public.leads` table.

6. **Route Integrity & Accessibility**
   - Added JSON `404` handling for unknown `/api/*` routes, a dedicated `noindex,nofollow` 404 view for unknown public paths, and consistent `Escape` key / backdrop dismissal across site modals without blocking `window.prompt` dialogs.

---

## PoC Verification

All verification checks were executed against the running Express + Vite server at `http://127.0.0.1:3000` (with `data/cms-store.json` cleanly restored afterwards so `GET /api/auth/status` returns `{"hasAdmin":false,"universityName":"Online Manipal"}`):

- **Build & Type Check**:
  - `npm run build` (`compile_applet`): **Passed**
  - `tsc --noEmit` (`lint_applet`): **Passed** (0 errors)
  - `bun audit`: **Passed** (0 vulnerabilities across 273 packages)

- **Public Routes, Assets & SEO Endpoints**:
  - `GET /`, `/blogs/`, `/blogs/category/technology-ai/`, `/blogs/prompt-engineering-for-mba-students-practical-guide/`, `/sitemap.xml`, `/robots.txt`, `/admin/`, `/api/health`, `/api/public/settings`, `/api/public/categories`, `/api/public/blogs` all returned HTTP `200` with `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin`.
  - `/admin/` returned `X-Robots-Tag: noindex, nofollow`; `/robots.txt` disallows `/admin/` and `/api/`; `/sitemap.xml` lists published blog posts.
  - All 14 referenced static asset paths (`/assets/rankings/*.png`, `/assets/certificate/sample_certificate.png`, `/src/assets/images/*.jpg`) returned HTTP `200`.
  - Unknown API route `GET /api/unknown-endpoint` returned HTTP `404` JSON (`{"error":"API endpoint not found."}`).

- **Authentication, CSRF, RBAC, Sanitization & Media Path Confinement**:
  - `GET /api/admin/stats` unauthenticated -> `401`.
  - `POST /api/auth/setup` initial creation -> `201` with `HttpOnly` session cookie; second setup attempt -> `403`.
  - Cookie-authenticated `POST /api/admin/categories` without `X-Requested-With` -> `403`; with foreign `Origin: https://evil.example` -> `403`.
  - Author role `POST /api/admin/blogs` with `status: "published"` -> `201` downgraded to `pending_review`; Author `DELETE /api/admin/blogs/:id` -> `403`.
  - `POST /api/admin/blogs` with `featuredImage: "javascript:alert(1)"` -> `400`.
  - Draft blog `GET /api/public/blogs/:slug` -> `404`; patched to `scheduled` with past ISO date -> auto-promoted to `published` (`robots: "index,follow"`) and returned `200` with `<svg>`/`<script>` stripped and `href="/#courses"` + `data-cms-block="apply-cta"` preserved.
  - `POST /api/admin/media` with traversal filename `../../etc/passwd.png` -> confined under `/uploads/media/...` (`201`), served `200`, and removed cleanly via `DELETE` (`200`).

- **Live Supabase Diagnostics & Leads Proxy**:
  - `POST /api/leads` with invalid payload -> `400`.
  - `GET /api/admin/supabase-status` -> `200`: `{"supabaseUrl":"https://alczjjbvtiepelkttarr.supabase.co","hasServiceRole":true,"leadsReadable":true,"extendedColumnsPresent":false,"diagnosticMessage":""}`.
  - `POST /api/leads` valid submission -> `201`: `{"ok":true,"refId":"OMU-830768","usedFallbackColumns":true}` (verified saved via schema-compatible fallback to `public.leads`).
  - `GET /api/admin/leads` -> `200` (15 rows read live from Supabase `public.leads`).
