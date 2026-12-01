# Handoff

<!-- Rules: ~/.claude/doc-system.md. Overwritten each session, never appended. ≤50 lines. -->
_Updated: 2026-12-01_

## Last session

2026-12-01 (2nd): finished the test-org-units backend on `feat/test-org-units` (stopped at the context
limit before writing new tests). API tsc clean; existing suite 256/256 green.

## In progress

`plans/2026-12-01-test-org-units.md` (in-progress), branch `feat/test-org-units` (pushed, not merged).
Backend done: report payloads carry `is_test` (region/district/facility); crossing guards (400) in
`routes/admin.ts` facility PUT and `routes/admin-districts.ts` PUT; `testAssessmentSql(alias)` +
`deleteAssessment` in `lib/test-org.ts`; `DELETE /my-assessments/:id` (owner) and
`DELETE /admin/reviews/:id` (admin), both 404 unless test; `is_test` on my-assessments + reviews
list/detail rows; `POST /survey/sessions/:id/autofill` (403 outside a test facility); `in_test_org` on
the user payload (`sanitiseUser`, so login + `/auth/me`); workbook snapshot excludes test units/users
and lists them in `snap.reserved` (codes/emails/national ids rejected on import).
Stopped before: new tests (none written yet).

## Next

1. Tests (`apps/api/test/test-org.test.ts`), per plan → Tests. Add `{ isTest }` to `createRegion` in
   `test/helpers.ts` (`resetDb()` wipes the seeded units). Autofill needs a domain + items: see the
   fixture in `test/catalogue-import.test.ts:33`. Reviews are mounted at `/admin/reviews` in `testApp`.
2. Web: "Test" badges (national rows `test: true`, report headers `is_test`), Delete button + confirm
   on My Assessments and the admin review views (`is_test`), "Fill all (test)" on SurveyPage when
   `user.in_test_org` (load the returned `survey_data` into the SurveyJS model).
3. Full test run, web tsc vs baseline, report done, then ask before the live test pass.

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
