# Handoff

<!-- Rules: ~/.claude/doc-system.md. Overwritten each session, never appended. ≤50 lines. -->
_Updated: 2026-12-09_

## Last session

2026-12-09: Freddie merged PRs #1–#3 upstream plus 15 commits of his own (app under `<site>/wca/`, website at `<site>/`,
demo admin from `.env`); labworkforce.online already runs it. Plan signed off; upstream merged into branch
`chore/sync-upstream` (pushed), API tests 303/303, web tsc 61 errors (all pre-existing).

## In progress

[plans/2026-12-09-sync-upstream-landing.md](plans/2026-12-09-sync-upstream-landing.md): step 1 done (merge `8342685` +
fork adaptations `30df72f`). Stopped before step 2.

## Next

1. On `chore/sync-upstream`, do plan steps 2–4: carry over the fork landing copy (diff `deba202..feat/landing-page`
   for `landing.json` + `PublicHomePage.tsx`); `VITE_APP_PATH`/`APP_PATH` (default `wca`, ours `tool`) in `paths.ts`,
   `nginx/Dockerfile`, `docker-compose.yml`, `.env` examples; "Get started", header "Login"/"Open the app"; lucide
   `Moon` in `mode-toggle.tsx`.
2. Step 5 checks (web `tsc` must stay at 61 errors), then ask the user before the live pass.
3. Then deploy UAT → prod (each with go-ahead) and the cleanup in plan step 8.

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
