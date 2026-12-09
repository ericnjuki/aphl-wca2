# Sync upstream (Freddie's landing review) into fork main; app at /wca/tool

**Status:** in-progress (signed off by the user, 2026-12-09)
**Started:** 2026-12-09
**Supersedes, once done:** [2026-12-07-landing-upstream-pr.md](2026-12-07-landing-upstream-pr.md), [2026-12-07-demo-accounts.md](2026-12-07-demo-accounts.md)

## Why

Freddie merged our PRs #1–#3 upstream (`origin/main` `f33a866`) plus 15 commits of his own. The app moved to
`<site>/wca/` with the website at `<site>/`, and a demo admin now comes from `.env`. Fork `main` has none of it.
`feat/landing-page` (UAT) is the older version of the same code. User decision (2026-12-09): keep the website at the
site root and put the app at a configurable path, **`/tool/`** on our sites: prod `apps.nphl.go.ke/wca/` = website,
`apps.nphl.go.ke/wca/tool/` = app. Also rename two buttons.

## Steps

1. **Merge** `origin/main` into fork `main` on branch `chore/sync-upstream`. Upstream rewrote its history, so there is no
   shared ancestor. A temporary `git replace 8bc9e14 4ef4038` (identical trees) gives the correct base, and is deleted after
   the merge. After this merge, later syncs need no workaround. Conflict resolutions:
   - `MonitorRegions.tsx`: stays deleted (fork removed it; upstream only changed a link).
   - `auth.ts`, `admin.ts`, `env.ts`, `.env` examples, `docker-compose.yml`: keep both sides (fork logic + upstream's
     `DEMO_ADMIN_*` / `DEMO_DATA` / `PASSWORD_LOCKED_USERS`).
   - Page and report link conflicts (`UsersPage`, `SetupPage`, `ReportsPage`, `MyAssessmentsPage`, `NationalReport`,
     `menu-list`): fork code with upstream's `appBase` links.
2. **Carry over fork-only landing copy** from `feat/landing-page`: site org labels (County/Sub-county via
   `useOrgLabels`) in the about, steps and reports text, and "Six roles…" in place of "Three roles…".
3. **App path setting:** new build arg `VITE_APP_PATH` (default `wca`, same as upstream). `paths.ts`:
   `appBase = siteBase + APP_PATH + "/"`. Plumbed through `nginx/Dockerfile` and `docker-compose.yml` as
   `APP_PATH` (`.env`, default `wca`). Our servers set `APP_PATH=tool`. Small and generic, so it can be offered
   upstream later (only with your go-ahead).
4. **Labels (fork only, English only; landing has no sw/pt yet):**
   - Landing hero "Try online" → **"Get started"** (signed in it still says "Open the app").
   - Website header "Tool" → **"Login"**. When signed in, the header says "Open the app" instead.
   - Theme toggle: plain crescent moon (lucide `Moon`) instead of Radix's `MoonIcon` with stars (user, 2026-12-09).
5. **Checks:** API tests, web `tsc` against a clean-tree baseline (~62 pre-existing errors), production build with
   `VITE_BASE_URL=/wca/ VITE_APP_PATH=tool`.
6. **Live test pass** (after your approval): website at `/`, Get started and Login → `/tool/` login form, sign in, app
   pages and reports, old app links (`/reports`, `/users`) redirect to `/tool/...`, public and in-app docs, theme.
7. **Deploy, each with your go-ahead:** UAT (`wca.ken-info.org`, switch from `feat/landing-page` to `main`, add
   `APP_PATH=tool`), then prod (`APP_PATH=tool`; `DEMO_*` stay unset).
8. **Cleanup:** merge to `main`, delete `chore/sync-upstream`, `feat/landing-page`, `feat/landing-docs`,
   `feat/landing-upstream`, `feat/demo-data`, `feat/password-locked-users` (local + fork). Mark both earlier plans
   `done` and archive them. DECISIONS: website/app split + `APP_PATH`, and the upstream history rewrite. Drop the
   TODO/HANDOFF items made moot (demo box removal is now just unsetting `.env` on labworkforce.online).

## User-facing changes to call out (prod)

- `apps.nphl.go.ke/wca` shows the **public website** first, not the login form. Staff reach the login form via
  "Login" or "Get started", or at `/wca/tool/`.
- Existing bookmarks (`/wca/reports/...`, `/wca/users`) redirect to `/wca/tool/...`, keeping query and hash.
  **Recovery:** fully reversible: rebuild with a different `APP_PATH`, or redeploy the previous commit. No DB changes:
  the merge adds no migrations, and the demo admin and demo data only run when their `.env` values are set.
