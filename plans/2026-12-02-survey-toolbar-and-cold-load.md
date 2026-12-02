# Survey: toolbar Clear/Save and cold `?domain=` load

**Status:** in-progress
_Started: 2026-12-02. Branch: `fix/survey-toolbar-cold-load`. File: `apps/web/src/pages/SurveyPage.tsx`._

## Bugs

1. **Clear/Save always disabled** (since the initial commit). An effect clears `isSurveying` whenever
   `survey.currentPageNo === 0`. With `firstPageIsStartPage: true`, SurveyJS doesn't count the start page as a
   page, so page 0 is the first question page: the flag is cleared as soon as `onStarted` sets it.
2. **Empty survey on a cold `/?domain=X` load.** The questionnaire query key
   (`["assessments", domainCode, "assessment"]`) doesn't include `domains`. On a cold load the query runs
   before the domain list arrives and caches `null`. With `refetchOnMount: false`, it never runs again.
3. **Start fails while a draft exists** (found in the live pass; also on `main`). The survey's own Start button
   stays visible under the Resume banner and POSTs a new session → 409, leaving the questions open with no
   session. Start over hits the same 409: it already created the new session, then Start tries again.
4. **The domain picker can't leave `?domain=X`** (found in the live pass; also on `main`). The URL-sync effect
   resets `domainCode` to the URL's value whenever they differ, so a pick from the dropdown is undone.

## Changes

1. Delete the page-0 effect. `isSurveying` is already set by Start (`onStarted`), Resume, Clear, Start over and
   "Start again".
2. In `onComplete`, set `isSurveying(false)`, so a submitted assessment doesn't keep Save clickable or the
   domain picker locked.
3. Update the "Fill all (test)" button's comment, which explains the old workaround. Its `disabled` logic stays.
4. Questionnaire query: `enabled: !!domainCode && !!domains`.
5. Hide the survey's navigation (its Start button) while the Resume banner shows: `showNavigationButtons` is off
   while a draft exists and no survey is running, so the only choices are Resume and Start over.
6. `onStarted`: if an in-progress session already exists (after Start over), just set `isSurveying`; don't
   create another.
7. Picking a domain from the dropdown also writes it to `?domain=` (replace, drops `resume`), so URL and picker
   agree and a refresh keeps the pick.

Items 3–7 added after the live pass, at the user's request (2026-12-02).

## User-visible effect

Clear and Save work during a survey. The domain picker locks from Start until Clear, Submit or Start over (the
intended behaviour). Nothing here is permanent: Clear only resets the screen; the saved draft stays on the server
and comes back through the Resume banner.

## Verification

- Web `tsc` diffed against the clean-tree baseline (62 pre-existing errors).
- Live browser pass, after the user approves one: cold `/?domain=X` load; Start → answer → Save → Clear →
  Resume; Submit, then switch domain (from `?domain=X`); Resume from My Assessments (`?resume=1`); with a draft
  pending, Start is hidden; Start over → Start begins the survey with Clear/Save enabled, no 409.
- Then merge to `main`, deploy to UAT and prod (each with the user's go-ahead).
