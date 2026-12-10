# TODO

<!-- Rules: ~/.claude/doc-system.md (dated items, ≤3 lines each, Now ≤15, done = delete) -->

## Now

Nothing.

## Later

- (2026-11-12, moved to Later 2026-12-10) Email for account-created / password-reset. Not needed now: admins see the
  temp password on create/reset and users must change it on first login. Revisit if admins find the hand-over a
  burden or users want self-service reset; sender per `~/Projects/.claude/mail.md`.

- (2026-12-04) Translate the landing copy (`apps/web/src/locales/en/landing.json`) into sw and pt; they fall back to English.

- (2026-11-10) Deferred: Chrome logs "Permissions-Policy: Unrecognized feature" (attribution-reporting,
  private-aggregation, join-ad-interest-group, run-ad-auction, browsing-topics). Not from our nginx or
  API, and not on `/wca/` at either layer. Harmless.

- (2026-11-10) Offer the hosting switches (BASE_PATH, external TLS, root redirect) upstream as a
  code-only PR from `fork` (see DECISIONS → Repo / Workflow). Needs the user's go-ahead.
