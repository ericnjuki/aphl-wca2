# Handoff

<!-- Rules: ~/.claude/doc-system.md. Overwritten each session, never appended. ≤50 lines. -->
_Updated: 2026-12-02_

## Last session

2026-12-02: fixed both survey bugs (Clear/Save always disabled; empty survey on a cold `/?domain=X` load) on
`fix/survey-toolbar-cold-load` (`50cd292`, pushed). Types match the 62-error baseline.

## In progress

[plans/2026-12-02-survey-toolbar-and-cold-load.md](plans/2026-12-02-survey-toolbar-and-cold-load.md): code done,
waiting for the user's approval of a live browser test pass.

## Next

1. Live test pass (per the plan's Verification), then merge to `main`, deploy UAT, then prod (user's go-ahead each).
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
