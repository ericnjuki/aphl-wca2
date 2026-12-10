# Handoff

<!-- Rules: ~/.claude/doc-system.md. Overwritten each session, never appended. ≤50 lines. -->
_Updated: 2026-12-10_

## Last session

2026-12-10: Landing-branch leftovers (docs org-label tokens, restored fork-only developer docs, DECISIONS/TODO/plans)
merged to `main` and live on UAT and prod (`87b719e`); `/docs` checked on both. Upstream sync plan done and archived;
`feat/landing-page` (`07c1f0f`) and `feat/landing-docs` (`414877e`) deleted.

## In progress

Nothing.

## Next

1. Pick the next item from TODO `## Now` (account/password-reset email: needs the SMTP provider decision first).

## Gotchas

- API demo-admin test can time out (5s) in a full parallel run; passes alone and on rerun.
- Vite's dev server rejects other hostnames: Playwright `page.route` forwards `labworkforce.online:<port>` to `localhost`.
- UAT's admin no longer uses the seed password. For API checks, stop `wca-api`, insert a temp admin with
  `sqlite3` into the `aphl-wca2_api_data` volume (sql.js holds the DB in memory: never write it live), start, and delete after.
- Local fork API: scratch `DB_PATH` seeds admin/`APHLwca2024` (first-login change); Vite with
  `MSYS_NO_PATHCONV=1 VITE_API_URL=/api/v1`.
- pt/sw `common.json` contain duplicate keys: never JSON round-trip them; insert text.
- Repo files are CRLF: scripted replacements must normalise `\r\n` (or use Edit).
- Git Bash mangles `/wca`-style args: `export MSYS_NO_PATHCONV=1`. PowerShell → ssh: send scripts base64-encoded.
