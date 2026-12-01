# Handoff

<!-- Rules: ~/.claude/doc-system.md. Overwritten each session, never appended. ≤50 lines. -->
_Updated: 2026-12-01_

## Last session

2026-12-01 (3rd): wrote the test-org API tests (`apps/api/test/test-org.test.ts`, 21 tests; `createRegion`
takes `{ isTest }`). Full API suite 277/277 green, API tsc clean.

## In progress

`plans/2026-12-01-test-org-units.md` (in-progress), branch `feat/test-org-units` (pushed, not merged).
Backend + tests done (see the plan for the API surface). Stopped before: web UI.

## Next

1. Web: "Test" badges (national rows `test: true`, report headers `region/district/facility.is_test`),
   Delete button + confirm on My Assessments (`DELETE /my-assessments/:id`) and the admin review views
   (`DELETE /admin/reviews/:id`), both when `is_test`; "Fill all (test)" on SurveyPage when
   `user.in_test_org` (`POST /survey/sessions/:id/autofill`, load the returned `survey_data` into the
   SurveyJS model).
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
