# Handoff

<!-- Rules: ~/.claude/doc-system.md. Overwritten each session, never appended. ≤50 lines. -->
_Updated: 2026-12-01_

## Last session

2026-12-01: test org units approach approved (random-spread autofill; UAT and prod) and the plan
signed off; implementation started on branch `feat/test-org-units` (stopped at the context limit).

## In progress

`plans/2026-12-01-test-org-units.md` (in-progress), branch `feat/test-org-units` (WIP commit, not merged).
Done: migration 13 (`regions.is_test` + `run: seedTestOrg` hook in `db/migrations.ts`),
`apps/api/src/lib/test-org.ts` (seed, SQL fragments, `isTest*`, `userInTestFacility`, `isTestAssessment`),
national report exclusion + admin-only `test: true` rows (`routes/reports.ts`). tsc clean; migration +
reports-roles tests pass. No new tests written yet.
Stopped before: `is_test` on the region/district/facility report payloads (for the "Test" badge).

## Next

1. Finish the backend per the plan: report payload `is_test`; crossing guards in `routes/admin.ts`
   (facility PUT/POST district change) and `routes/admin-districts.ts` (region change); delete
   endpoint(s) using `isTestAssessment` (hard delete ua + uar, 404 otherwise); `POST /survey/sessions/:id/autofill`
   (keys = `${domain.code}-${domain.version}-${competency}-${subcompetency}`, see `lib/survey-responses.ts`);
   `in_test_org` on the `/auth/me` user payload; workbook export/import exclusion (use `TEST_*_SQL`
   fragments; import disables users missing from the Users tab, so test users must be excluded from the snapshot).
2. Tests (plan → Tests). Note `test/helpers.ts` `resetDb()` wipes the seeded test units: add a helper
   that creates an `is_test` region.
3. Web: "Test" badges, Delete button + confirm (My Assessments), "Fill all (test)" on SurveyPage.
4. Full test run, web tsc vs baseline, report done, then ask before the live test pass.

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
