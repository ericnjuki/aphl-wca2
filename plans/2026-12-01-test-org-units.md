# Test org units: a sandbox county for testing the full flow on prod
**Status:** in-progress

Approach approved 2026-12-01 (random-spread autofill; on UAT and prod). Fork-only change, same as the
role model. Like lsa-tool's Test Facility: everything is API-enforced, nothing relies on the UI.

## Model

- **One test county, flagged; everything under it is test.** Migration 13 adds
  `regions.is_test INTEGER NOT NULL DEFAULT 0` and seeds (if absent) one test county
  (code `TEST`), one test sub-county (`TEST-SC`) in it, and one test facility (`TEST-FAC`) in that,
  linked to every department. Names use the deployment labels ("Test County", "Test Sub-county",
  "Test Facility"), seeded from code at startup (labels are env), not in migration SQL.
- A sub-county or facility **is test exactly when its county is** (`lib/test-org.ts`:
  `isTestRegion`, `isTestFacility`, `testRegionIds`). No flag on districts/facilities.
- **The flag is fixed:** no API or UI sets or clears `is_test`. Renaming the test units is allowed.
- **No crossing:** the admin API refuses (400) moving a sub-county into/out of the test county, and
  moving a facility to a sub-county on the other side. Creating new sub-counties/facilities inside
  the test county is allowed (they're test).
- Test users are ordinary users with ordinary roles placed in the test units (DECISIONS: no role
  exceptions for admins).

## Reports

- Response rows snapshot region/district/facility at submission, so real county, sub-county and
  facility reports already exclude test data. Nothing changes there.
- **National report:** the test county is dropped from the rows, totals, averages, "unassigned"
  counts and the suppression remainder, for every role. **Admins only** get it back as an extra row
  flagged `test: true`, outside the totals, so they can open the test county report.
- The test county's own reports (and its sub-county/facility/department/individual reports) work
  normally for admins and for test users scoped to them, so report pages can be tested on prod.
- UI: a "Test" badge on test rows and on the report header of a test entity.

## Delete test assessments

- `DELETE /api/v1/my-assessments/:id` (owner) and the same for admins on any user's assessment
  (route under reviews or admin, decided in implementation). Hard delete of the `user_assessments`
  row and its `user_assessment_responses`.
- **Allowed only for a test assessment:** it has response rows and all of them are snapshotted in a
  test county; or it has none (in progress/abandoned) and the owner's current facility is test.
  Anything else → 404 (as lsa-tool), so a real assessment can't be touched by a crafted request.
- UI: a "Delete" button with a confirm dialog on test assessments in My Assessments (and wherever
  admins see a user's assessments). Real assessments show no button.

## One-click fill

- `POST /api/v1/survey/sessions/:id/autofill` (owner, in-progress session): returns `survey_data`
  with every item of the domain answered at a random level (`beginner`–`expert`, roughly 1 in 10
  `na`), built with the same question keys `extractResponses` reads, and saves it as the draft.
  403 unless the owner's current facility is test.
- UI: a "Fill all (test)" button on the survey page, shown only to users in a test facility; it
  loads the returned data into the SurveyJS model. Submit and review then run unchanged.
- `/auth/me` (or the user payload) gains `in_test_org: boolean` to drive the buttons.

## Setup workbook

- Export leaves out the test units and users placed in them (or assigned to the test county/sub-county).
- Import never archives, changes or disables them: test units and their users are excluded from the
  snapshot the planner diffs against, so their absence from a workbook means nothing. A workbook that
  names a test unit's code is rejected for that row (code reserved).

## Hard to reverse (sign-off)

- **Hard delete of test assessments:** gone for good, no undo. Recovery: take the assessment again.
  Real data can't be hit (API check above).
- **Migration 13 on prod:** forward-only, additive (one column, three rows). Backup of `api_data`
  and `.env` before deploying, as for the role model. Removing the test units later = a new
  migration (or admin delete once their test assessments are deleted; the history guard blocks it
  while any remain).

## Tests (`apps/api/test`)

- National report excludes test data for each role; admin gets the flagged extra row.
- Test county report works for a test county coordinator; real county report unaffected.
- Delete: allowed for test (owner, admin), 404 for real, 404 for another user's (non-admin).
- Autofill: 403 outside test org; inside, all keys present and `complete` writes every response.
- Crossing guards on facility/sub-county moves; `is_test` not writable via the regions CRUD.
- Workbook: export omits test units/users; import without them leaves them untouched.

## Rollout

1. Branch `feat/test-org-units`; implement; API tests + web type check (diff vs baseline).
2. Live test locally (Playwright) on approval: test facility staff fills, submits; facility admin
   approves; reports; delete; real-unit regressions.
3. UAT deploy, check; then prod on your go-ahead (backup first), migration 13 applied.
4. Create test users on prod (one per role in the test units) after deploy, with your go-ahead.

## Admin bulk delete (added 2026-12-01, approach not yet approved)

User asked for an admin delete with multiselect and "Delete all". Proposed: an admin-only
"Test assessments" page (own menu item) listing every test assessment, any status (person, facility,
domain, status, date), with row checkboxes, "Delete selected" and "Delete all", one confirm dialog
stating the count. API: `GET /admin/test-assessments` and `POST /admin/test-assessments/delete`
(`{ ids }` or `{ all: true }`), admin only, each id re-checked with `isTestAssessment` (non-test ids
skipped and counted, never deleted), one transaction. Hard to reverse: undo-less; recovery = retake.
Open: separate page (recommended) vs an admin-only tab on Reviews.
