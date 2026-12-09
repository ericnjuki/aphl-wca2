# Handoff

<!-- Rules: ~/.claude/doc-system.md. Overwritten each session, never appended. ≤50 lines. -->
_Updated: 2026-12-09_

## Last session

2026-12-09: Plan steps 2–6 done and UAT deployed: `wca.ken-info.org` runs `chore/sync-upstream` (`5a054ec`) with
`APP_PATH=tool` (website at `/`, app at `/tool/`); signed-out browser checks passed.

## In progress

[plans/2026-12-09-sync-upstream-landing.md](plans/2026-12-09-sync-upstream-landing.md): steps 1–6 + UAT half of step 7
done. Stopped before the prod deploy (needs the user's go-ahead).

## Next

1. With the user's go-ahead, deploy prod (`analytics-svr`, `ssh -A`): check out the branch (or `main` after merging),
   add `APP_PATH=tool` to `.env`, `up -d --build` with the external overlay; check `apps.nphl.go.ke/wca/` + `/wca/tool/`.
2. Plan step 8 cleanup; switch UAT to `main` after the merge; delete `~/projects/aphl-wca2/.env.bak-2026-12-09` on UAT
   (and prod's, if made) once prod is verified.

## Gotchas

- Upstream rewrote its history: fork `main` and `origin/main` share no ancestor until `chore/sync-upstream` is merged into
  `main`. Don't merge `origin/main` into any other fork branch before that.
- API demo-admin test can time out (5s) in a full parallel run; passes alone and on rerun.
- UAT runs `chore/sync-upstream`: switch it to `main` before deleting that branch.
- Vite's dev server rejects other hostnames: Playwright `page.route` forwards `labworkforce.online:<port>` to `localhost`.
- UAT's admin no longer uses the seed password. For API checks, stop `wca-api`, insert a temp admin with
  `sqlite3` into the `aphl-wca2_api_data` volume (sql.js holds the DB in memory: never write it live), start, and delete after.
- Local fork API: scratch `DB_PATH` seeds admin/`APHLwca2024` (first-login change); Vite with
  `MSYS_NO_PATHCONV=1 VITE_API_URL=/api/v1`.
- pt/sw `common.json` contain duplicate keys: never JSON round-trip them; insert text.
- Repo files are CRLF: scripted replacements must normalise `\r\n` (or use Edit).
- Git Bash mangles `/wca`-style args: `export MSYS_NO_PATHCONV=1`. PowerShell → ssh: send scripts base64-encoded.
