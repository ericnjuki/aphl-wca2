# Handoff

<!-- Rules: ~/.claude/doc-system.md. Overwritten each session, never appended. ≤50 lines. -->
_Updated: 2026-12-01_

## Last session

2026-12-01 (4th): admin bulk delete API (`/admin/test-assessments`) and the whole web side of test org units;
national Excel export skips test counties. API 281/281, web 73/73, web tsc no new errors (62 baseline), build OK.

## In progress

`plans/2026-12-01-test-org-units.md` (in-progress), branch `feat/test-org-units` (pushed, not merged).
All code written; waiting on the user's go-ahead for the live test pass (rollout step 2).

## Next

1. On approval: live test locally with Playwright (plan → Rollout step 2): test-facility staff uses
   "Fill all (test)", submits; facility admin approves; national report shows the test county only in the
   admin's separate "Test counties" section; Test badges on region/district/facility headers; delete from
   My Assessments, from the Reviews sheet (admin), and bulk on the admin "Test assessments" page;
   real-unit regressions (no badges, no delete, no fill button).
2. UAT deploy and check, then prod on the user's go-ahead (backup first; migration 13), then test users.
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
