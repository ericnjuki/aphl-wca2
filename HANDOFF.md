# Handoff

<!-- Rules: ~/.claude/doc-system.md. Overwritten each session, never appended. ≤50 lines. -->
_Updated: 2026-12-01_

## Last session

2026-12-01 (6th): test org units checked on UAT (API check, all passed; temp users removed), merged to `main`
(`1df4291`) and deployed to prod (migration 13 applied; backup `~/backups/wca2-*-pre-test-org-units-20261201-133402`).
Prod check skipped by the user. UAT is back on `main`; plan archived. Added prod test user `test.staff`
(staff, Test Facility, id 4; inserted via sqlite with the API stopped, backup `pre-test-user-20261201-134100`).

## In progress

Nothing.

## Next

1. Fix the two survey bugs in `TODO.md ## Now` (Clear/Save always disabled; empty survey on a cold
   `/?domain=X` load), on one branch: propose the fix, get approval, then ship them in one deploy.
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
