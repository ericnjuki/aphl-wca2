# Handoff

<!-- Rules: ~/.claude/doc-system.md. Overwritten each session, never appended. ≤50 lines. -->
_Updated: 2026-12-09_

## Last session

2026-12-09: Upstream sync live. `main` (`974c9ca`) runs on UAT and prod with `APP_PATH=tool` (website at the site root,
app at `<site>/tool/`); prod DB copy at `~/backups/wca-workforce-2026-12-09-pre-sync.db` (mode 600) on analytics-svr.
Deleted branches `chore/sync-upstream`, `feat/landing-upstream`, `feat/demo-data`, `feat/password-locked-users`.

## In progress

[plans/2026-12-09-sync-upstream-landing.md](plans/2026-12-09-sync-upstream-landing.md) step 8, paused: `feat/landing-page`
was never merged into fork `main`, and some fork-only work on it is missing from `main`: the `/docs` org-label tokens
(`fill-labels.ts`, tokenised docs, `ORG_LEVEL*_LABEL` rows in developers.md), plus a DECISIONS entry (two scroll
models), 2 TODO Later items (Shot image sizes, sw/pt landing copy) and 3 plans (12-04 landing, 12-07 x2). Waiting on
nothing: the user approved carrying them over (2026-12-09), to do next session.

## Next

1. Carry those over to `main` (approved): re-apply the docs tokens on top of upstream's current docs (diff
   `6ec580d`, `414877e` on `feat/landing-page`), checks, short live check of `/docs`, redeploy UAT then prod (each with
   go-ahead).
2. Then delete `feat/landing-page` + `feat/landing-docs` (local + fork), archive the plans, DECISIONS entry for the
   website/app split + `APP_PATH` and the upstream history rewrite.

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
