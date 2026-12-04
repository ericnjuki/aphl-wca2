# TODO

<!-- Rules: ~/.claude/doc-system.md (dated items, ≤3 lines each, Now ≤15, done = delete) -->

## Now

- (2026-12-04) **Bug (UAT, `feat/landing-page`): public landing/docs pages don't scroll with the wheel, touch or keys.** Only
  the header anchor links move the page. Fix before any merge; see HANDOFF → Next 1.

- (2026-12-04) Landing page: swap the demo placeholders (`labuser` / `labpw` in `apps/web/src/components/public/public-paths.ts`)
  for the real sandbox facility-admin account before deploying. Waiting on the user.

- (2026-11-12) Email for account-created / password-reset (no mail code exists yet). Separate plan after the
  role model. Open: which SMTP/provider (NPHL relay, M365, Brevo/SendGrid?) and whether to mail on create too.

## Later

- (2026-12-04) Landing `Shot` `<img>`s have no width/height, so on a cold cache the header "Capabilities" link lands
  ~76px low (an image above loads after the scroll). Give the images intrinsic sizes (`PublicHomePage.tsx`).

- (2026-12-04) Bare `/wca` (no trailing slash) 404s under nginx; add a `location = ${BASE_PATH}` → `${BASE_PATH}/` redirect.

- (2026-12-04) Translate the landing copy (`apps/web/src/locales/en/landing.json`) into sw and pt; they fall back to English.

- (2026-11-10) Deferred: blank page after deploy (stale `index.html` → 404 on lazy chunks, "Failed to fetch
  dynamically imported module"; a reload fixes it). `index.html` has no Cache-Control. Candidate fix:
  `add_header Cache-Control "no-cache" always;` in `location ${BASE_PATH}/` of `nginx/snippets/wca-app.conf.template`.

- (2026-11-10) Deferred: Chrome logs "Permissions-Policy: Unrecognized feature" (attribution-reporting,
  private-aggregation, join-ad-interest-group, run-ad-auction, browsing-topics). Not from our nginx or
  API, and not on `/wca/` at either layer. Harmless.

- (2026-11-10) `apps/web/index.html` favicon points at `/vite.svg`, which doesn't exist (also broken
  upstream) and ignores `BASE_PATH`. Use the MoH crest (user, 2026-12-02): build a 16/32/48 `.ico` from
  `../aphl-metrics/public/moh_logo.png` (637×600); `../dsru-dashboard/src/app/favicon.ico` is MoH but 32×27 and blurry.

- (2026-11-10) Offer the hosting switches (BASE_PATH, external TLS, root redirect) upstream as a
  code-only PR from `fork` (see DECISIONS → Repo / Workflow). Needs the user's go-ahead.
