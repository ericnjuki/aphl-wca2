# Handoff

<!-- Rules: ~/.claude/doc-system.md. Overwritten each session, never appended. ≤50 lines. -->
_Updated: 2026-12-01_

## Last session

2026-12-01 (3rd): wrote the test-org API tests (`apps/api/test/test-org.test.ts`, 21 tests; `createRegion`
takes `{ isTest }`). Full API suite 277/277 green, API tsc clean.

## In progress

`plans/2026-12-01-test-org-units.md` (in-progress), branch `feat/test-org-units` (pushed, not merged).
Backend + API tests done. Web: files surveyed, nothing edited yet (stopped at the context limit).

## Next

1. Web, decided layout (shadcn, match existing):
   - `types/reports.ts`: `test?: boolean` on `NationalItem`; `is_test: boolean` on the region/district/
     facility objects. `AuthUser.in_test_org: boolean` (`store/auth.ts`).
   - `NationalReport.tsx`: filter `test` rows out of the chart/table/coverage; for admins render them in
     a separate `MaturityBreakdownTable` below ("Test {region.many}, left out of the figures above",
     row click opens the region). Empty state only if no real respondents and no test respondents.
   - Small `TestBadge` (outline amber Badge like MyAssessmentsPage `statusBadge`) next to the `<h2>` in
     `RegionReport`/`DistrictReport`/`FacilityReport` when `is_test`.
   - `MyAssessmentsPage.tsx`: `is_test` on `MyAssessment`; TestBadge + "Delete" button in the actions
     cell, AlertDialog confirm (pattern: `components/setup/DistrictsTab.tsx:220`), `api.delete`, toast,
     invalidate `my-assessments`, `admin/reviews`, `reports`.
   - `ReviewsPage.tsx` (pending only): `is_test` on `ReviewRow`; TestBadge; admin-only Delete in the
     sheet footer with the same confirm. Approved test submissions: owner deletes them from My
     Assessments (the individual report lists no assessment ids, so no admin button there).
   - `SurveyPage.tsx` (562 lines; model built ~l.195, resume restore ~l.311, buttons ~l.423-493):
     "Fill all (test)" button when `user.in_test_org` and a session is active → `POST
     /survey/sessions/:id/autofill`, then `survey.data = JSON.parse(survey_data)`, `setCanSave(true)`.
0. Admin bulk delete: approved as a separate admin-only page (plan → "Admin bulk delete"). Build API
   (+ tests) and page with step 1.
2. Web tsc vs baseline, report done, then ask before the live test pass.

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
