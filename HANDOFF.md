# Handoff

<!-- Rules: ~/.claude/doc-system.md. Overwritten each session, never appended. ≤50 lines. -->
_Updated: 2026-12-01_

## Last session

2026-12-01 (5th): live test pass of test org units (Playwright, local) passed: fill+submit, approve, national
report (test county only in admin's "Test counties"), Test badges, owner/sheet/bulk deletes, real-unit 404/403s.
Fixed during it: "Fill all (test)" was always disabled (gated on `isSurveying`, see TODO); now gated on the session.

## In progress

`plans/2026-12-01-test-org-units.md` (in-progress), branch `feat/test-org-units` (pushed, not merged).
Live test done; next is rollout step 3 (UAT deploy).

## Next

1. UAT deploy of `feat/test-org-units` and check (fill/approve/report/delete on UAT).
2. Prod on the user's go-ahead (backup `api_data` + `.env` first; migration 13), then create test users
   (one per role in the test units) with the user's go-ahead.
3. Merge to `main`, delete the branch, archive the plan, drop the TODO item.

## Gotchas

- Local live testing: `apps/web` has no `.env`, so `VITE_API_URL` defaults to `http://localhost:3000`
  and sessions break (cross-site cookie). Start Vite with `MSYS_NO_PATHCONV=1 VITE_API_URL=/api/v1`.
  Use a scratch `DB_PATH` (local `data/workforce.db` is empty: admin only).
- Web `tsc` has 62 pre-existing errors: run `npx tsc --noEmit -p tsconfig.app.json` and diff against a
  clean-tree baseline (`git stash`).
- pt/sw `common.json` contain duplicate keys: never JSON round-trip them; insert text.
- Repo files are CRLF: scripted replacements must normalise `\r\n` (or use Edit).
- Git Bash mangles `/wca`-style args (docker `-e`, curl `-w`, `VITE_API_URL`): `export MSYS_NO_PATHCONV=1`.
- PowerShell → ssh: send multi-line scripts base64-encoded (`echo <b64> | base64 -d | bash`).
