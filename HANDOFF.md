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

User's order (2026-12-10) for the first four TODO `## Now` items, one plan + sign-off each (or one combined plan):
1. Docs `/wca/...` app links → `{{app}}`-style token from `paths.ts`.
2. Favicon: MoH crest `.ico` (16/32/48), honouring `BASE_PATH`.
3. `Cache-Control: no-cache` on `index.html` (blank page after deploy).
4. Landing `Shot` image intrinsic sizes.
Then deploy UAT → prod (each with go-ahead). Email item stays blocked on the provider decision.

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
