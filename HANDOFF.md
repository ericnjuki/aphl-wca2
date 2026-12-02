# Handoff

<!-- Rules: ~/.claude/doc-system.md. Overwritten each session, never appended. ≤50 lines. -->
_Updated: 2026-12-02_

## Last session

2026-12-02: fixed four survey bugs in `SurveyPage.tsx` (Clear/Save always disabled; empty survey on a cold
`/?domain=X` load; Start with a draft pending → 409, incl. Start over → Start; picker couldn't leave `?domain=X`).
Live Playwright pass 23/23 on a scratch DB (cleaned up). Merged to `main` (`fa5f809`), deployed to UAT.

## In progress

[plans/2026-12-02-survey-toolbar-and-cold-load.md](plans/2026-12-02-survey-toolbar-and-cold-load.md): live on
UAT; prod deploy waits on the user's go-ahead.

## Next

1. Get the user's go-ahead, then deploy `main` to prod (pull + overlay rebuild, as in DECISIONS → prod; web-only
   change, no migration). Then mark the plan `done` and archive it.
2. Email (account created / password reset) waits on the user picking a mail provider.

## Gotchas

- UAT's admin no longer uses the seed password. For API checks, stop `wca-api`, insert a temp admin with
  `sqlite3` into the `aphl-wca2_api_data` volume (sql.js holds the DB in memory: never write it live), start, and delete after.

- Local live testing: `apps/web` has no `.env`, so `VITE_API_URL` defaults to `http://localhost:3000`
  and sessions break (cross-site cookie). Start Vite with `MSYS_NO_PATHCONV=1 VITE_API_URL=/api/v1`.
  Use a scratch `DB_PATH` (local `data/workforce.db` is empty: admin only).
- Web `tsc` has 62 pre-existing errors: run `npx tsc --noEmit -p tsconfig.app.json` and diff against a
  clean-tree baseline (`git stash`).
- pt/sw `common.json` contain duplicate keys: never JSON round-trip them; insert text.
- Repo files are CRLF: scripted replacements must normalise `\r\n` (or use Edit).
- Git Bash mangles `/wca`-style args (docker `-e`, curl `-w`, `VITE_API_URL`): `export MSYS_NO_PATHCONV=1`.
- PowerShell → ssh: send multi-line scripts base64-encoded (`echo <b64> | base64 -d | bash`).
