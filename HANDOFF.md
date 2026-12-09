# Handoff

<!-- Rules: ~/.claude/doc-system.md. Overwritten each session, never appended. ≤50 lines. -->
_Updated: 2026-12-09_

## Last session

2026-12-09: Plan steps 2–5 done on `chore/sync-upstream` (`b91939c` app path setting, `e392e4d` landing copy/labels/moon).
Checks: API 303/303 (one flaky demo-admin timeout, passed on rerun), web tsc 61 (unchanged), build with
`VITE_BASE_URL=/wca/ VITE_APP_PATH=tool` bakes `/wca/tool/`.

## In progress

[plans/2026-12-09-sync-upstream-landing.md](plans/2026-12-09-sync-upstream-landing.md): stopped before step 6
(live test pass), waiting for the user's go-ahead.

## Next

1. With the user's go-ahead, plan step 6 live pass (local, `VITE_APP_PATH=tool`).
2. Deploy UAT → prod (each with go-ahead; add `APP_PATH=tool` to both `.env`s), then plan step 8 cleanup.

## Gotchas

- Upstream rewrote its history: fork `main` and `origin/main` share no ancestor until `chore/sync-upstream` is merged into
  `main`. Don't merge `origin/main` into any other fork branch before that.
- API demo-admin test can time out (5s) in a full parallel run; passes alone and on rerun.
- UAT still runs `feat/landing-page` (old landing). Don't delete it until UAT runs `main`.
- Vite's dev server rejects other hostnames: Playwright `page.route` forwards `labworkforce.online:<port>` to `localhost`.
- UAT's admin no longer uses the seed password. For API checks, stop `wca-api`, insert a temp admin with
  `sqlite3` into the `aphl-wca2_api_data` volume (sql.js holds the DB in memory: never write it live), start, and delete after.
- Local fork API: scratch `DB_PATH` seeds admin/`APHLwca2024` (first-login change); Vite with
  `MSYS_NO_PATHCONV=1 VITE_API_URL=/api/v1`.
- pt/sw `common.json` contain duplicate keys: never JSON round-trip them; insert text.
- Repo files are CRLF: scripted replacements must normalise `\r\n` (or use Edit).
- Git Bash mangles `/wca`-style args: `export MSYS_NO_PATHCONV=1`. PowerShell → ssh: send scripts base64-encoded.
