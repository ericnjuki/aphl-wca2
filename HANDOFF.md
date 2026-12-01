# Handoff

<!-- Rules: ~/.claude/doc-system.md. Overwritten each session, never appended. ≤50 lines. -->
_Updated: 2026-12-01_

## Last session

2026-12-01 (6th): deployed `feat/test-org-units` to UAT (backup `~/backups/wca2-api_data-pre-test-org-units-20261201-120138.tgz`,
migration 13 applied) and ran an API check there (create test staff, fill all, submit, approve, national totals unchanged,
owner + bulk delete, real assessment delete refused): all passed. Temp users (ids 4-7) removed; UAT is back to 3 users.

## In progress

`plans/2026-12-01-test-org-units.md` (in-progress), branch `feat/test-org-units` (pushed, not merged; UAT runs it).
UAT checked; next is prod, which waits on the user's go-ahead.

## Next

1. Prod on the user's go-ahead (backup `api_data` + `.env` first; migration 13), then create test users
   (one per role in the test units) with the user's go-ahead.
2. Merge to `main`, delete the branch, put UAT back on `main`, archive the plan, drop the TODO item.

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
