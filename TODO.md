# TODO

<!-- Rules: ~/.claude/doc-system.md (dated items, ≤3 lines each, Now ≤15, done = delete) -->

## Now

- (2026-11-12) Email for account-created / password-reset (no mail code exists yet). Separate plan after the
  role model. Open: which SMTP/provider (NPHL relay, M365, Brevo/SendGrid?) and whether to mail on create too.

## Later

- (2026-12-04) Translate the landing copy (`apps/web/src/locales/en/landing.json`) into sw and pt; they fall back to English.

- (2026-11-10) Deferred: Chrome logs "Permissions-Policy: Unrecognized feature" (attribution-reporting,
  private-aggregation, join-ad-interest-group, run-ad-auction, browsing-topics). Not from our nginx or
  API, and not on `/wca/` at either layer. Harmless.

- (2026-11-10) Offer the hosting switches (BASE_PATH, external TLS, root redirect) upstream as a
  code-only PR from `fork` (see DECISIONS → Repo / Workflow). Needs the user's go-ahead.
