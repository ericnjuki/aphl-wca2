# Public demo accounts for labworkforce.online

**Status:** superseded by 2026-12-09-sync-upstream-landing.md
**Started:** 2026-12-07

## Why

The landing page's *Try it* button sends visitors to https://labworkforce.online/. Today its only account
is the national `admin` (assessed 2026-12-07: 1 user, 21 regions, 12 facilities, 20 domains, 5 assessment
attempts by admin, 1 pending review, so the reports are empty). Handing visitors that login would let them
change setup, users and the admin password. labworkforce.online runs **upstream** code (`origin/main`) on a
server we can't SSH into. So everything reaches it through PRs to upstream that Freddie merges and deploys.

Upstream has three roles: `staff` (takes assessments, sees own report), `monitor` (partner: summary reports
for assigned regions, small groups of under 3 people blanked) and `admin`. There is no facility admin.

## Decisions (user, 2026-12-07)

- Two public demo logins, both password-locked: **`staff`** (staff role) and **`monitor`** (monitor role,
  assigned to Test Region, where the demo data lives). labworkforce.online is itself a demo deployment, so
  there's no real data to keep from visitors.
- Two separate upstream PRs, each a branch cut from `origin/main` carrying code only (no fork docs).
- Demo data is **opt-in by env var**, never a plain migration: real installs never get it.
- Test before opening the PRs on our own branch, deployed to UAT as a separate stack.

## PR A: lock the password of named accounts (`feat/password-locked-users`)

- New env var `PASSWORD_LOCKED_USERS` (comma-separated usernames, empty by default).
- `POST /auth/change-password` answers 403 *"Password changes are disabled for this account"* for those users.
- An admin can still reset their password (`POST /admin/users/:id/reset-password`). That's the recovery path.
- No UI change needed: upstream only shows the change-password dialog on first login, and the demo
  accounts are created with `is_first_login = FALSE`.
- Passed through in `docker-compose.yml` (`PASSWORD_LOCKED_USERS: ${PASSWORD_LOCKED_USERS:-}`) and documented
  in `.env.example`.

## PR B: opt-in demo data (`feat/demo-data`)

- New env var `DEMO_DATA`: unset/empty = do nothing; `seed` = add the demo data on startup if it isn't
  there (idempotent, runs after migrations); `remove` = delete it on startup. It runs at boot because
  sql.js holds the DB in memory, so a separate script writing the file while the API runs would be
  overwritten.
- What `seed` adds, all from a fixed list in the seed code (`remove` deletes exactly that list):
  - Region **Test Region** (code `TST`; not `TEST`, which our fork's sandbox county already uses), two
    facilities in it (`TST-HOSP`, `TST-LAB`), linked to a few departments (existing ones by code, or new
    `TST-*` departments where missing).
  - Login accounts `staff` and `monitor` (password published on the landing page,
    `is_first_login = FALSE`).
  - About 10 non-login background staff (`test-staff-01`…, random unusable passwords) spread across both
    facilities, with **completed and approved** assessments in 3 or 4 domains and varied levels. That keeps
    every report bucket at 3+ people so the monitor view isn't blanked.
  - `staff` itself gets one approved assessment (report has content) and one pending.
- `remove` deletes those users, their sessions, assessments and responses, then the demo facilities and
  region, and new `TST-*` departments. Shared departments are only unlinked.
- **Hard to reverse:** `remove` permanently deletes anything visitors created under the demo accounts.
  That's intended. Recovery is setting `seed` again, which brings back the original demo data, not
  visitors' additions. Users outside the list are never deleted: if one has been placed in a Test Region
  facility (only an admin could do that), `remove` keeps that facility and logs it, so it can't fail midway.
- Passed through in `docker-compose.yml` and documented in `.env.example`.

## Landing page (our fork, `feat/landing-page`)

- *Try it* shows two credential pairs, **Staff** (`staff`) and **Partner** (`monitor`), each with
  copy buttons, replacing the `labuser` / `labpw` placeholders. The password is final once PR B is written.

## Testing

1. Local: a branch `test/demo-upstream` = `origin/main` + PR A + PR B. Run the API on a scratch DB with
   `DEMO_DATA=seed` and `PASSWORD_LOCKED_USERS=staff,monitor`, and check the API: logins work,
   change-password is 403 for both, admin reset still works, reports show demo data, the monitor sees only
   Test Region with no blanked rows. Then `remove` leaves zero demo rows, and `seed` twice adds no duplicates.
2. UAT (after the user's go-ahead): run `test/demo-upstream` as a **second compose stack** (own project
   name and volume, bound to `127.0.0.1`, reached through an SSH tunnel). UAT's normal stack and DB stay
   untouched: our fork's migration numbers clash with upstream's, so upstream code must never open UAT's DB.
   Playwright click-through as both demo users and as admin.
3. Tear the second stack down (containers, volume, image) and delete `test/demo-upstream` once the PRs are
   open.

## Then

- Open PR A and PR B against `APHL-Global-Health/workforce-competency` (user tells Freddie). Freddie sets the
  two env vars on labworkforce.online and restarts.
- Once live there: check both logins on labworkforce.online, then update the landing page and mark this `done`.

## Code notes for PR B (upstream `origin/main`)

- Startup: `apps/api/src/server.ts` runs migrations → seed → `seedAssessments` → `backfillResponses` → `persistDb`.
  Migrations are `{id, sql}`, forward only (1–11). Foreign keys aren't enforced.
- A monitor needs `user_regions` rows. The small-group threshold is `MIN_GROUP_SIZE = 3` (`routes/reports.ts`).
- Response rows come from `extractResponses()` (`lib/survey-responses.ts`): keys
  `${code}-${version}-${competency}-${subcompetency}`, values beginner/competent/proficient/expert/na. The org
  snapshot comes from `getOrgContext()` (`lib/org.ts`). Test helpers: `apps/api/test/helpers.ts`.
