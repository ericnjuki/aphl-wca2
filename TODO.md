# TODO

<!-- Rules: ~/.claude/doc-system.md (dated items, ≤3 lines each, Now ≤15, done = delete) -->

## Now

- (2026-11-12) Email for account-created / password-reset (no mail code exists yet). Separate plan after the
  role model. Open: which SMTP/provider (NPHL relay, M365, Brevo/SendGrid?) and whether to mail on create too.
- (2026-12-01) Test org units (test county/sub-county/facility) so the flow can be tested on prod: left out
  of all reports, test assessments deletable, one-click passthrough fill allowed only there (API-enforced,
  like lsa-tool's Test Facility). Plan: `plans/2026-12-01-test-org-units.md` (in progress); until then, test on UAT only.

- (2026-12-01) Bug (since initial commit): survey toolbar Clear/Save are always disabled: the effect in
  `SurveyPage.tsx` resets `isSurveying` when `currentPageNo === 0`, which is the first question page (start page).
- (2026-12-01) Bug: a cold load of `/?domain=X` shows an empty survey: the items query key lacks `domains`, so it
  caches `null` before the domain list arrives. Picking from the dropdown works.

## Later

- (2026-11-10) Deferred: blank page after deploy (stale `index.html` → 404 on lazy chunks, "Failed to fetch
  dynamically imported module"; a reload fixes it). `index.html` has no Cache-Control. Candidate fix:
  `add_header Cache-Control "no-cache" always;` in `location ${BASE_PATH}/` of `nginx/snippets/wca-app.conf.template`.

- (2026-11-10) Deferred: Chrome logs "Permissions-Policy: Unrecognized feature" (attribution-reporting,
  private-aggregation, join-ad-interest-group, run-ad-auction, browsing-topics). Not from our nginx or
  API, and not on `/wca/` at either layer. Harmless.

- (2026-11-10) `apps/web/index.html` favicon points at `/vite.svg`, which doesn't exist (also broken
  upstream) and ignores `BASE_PATH`. Cosmetic.

- (2026-11-10) Offer the hosting switches (BASE_PATH, external TLS, root redirect) upstream as a
  code-only PR from `fork` (see DECISIONS → Repo / Workflow). Needs the user's go-ahead.
