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

## Changes

1. Delete the page-0 effect. `isSurveying` is already set by Start (`onStarted`), Resume, Clear, Start over and
   "Start again".
2. In `onComplete`, set `isSurveying(false)`, so a submitted assessment doesn't keep Save clickable or the
   domain picker locked.
3. Update the "Fill all (test)" button's comment, which explains the old workaround. Its `disabled` logic stays.
4. Questionnaire query: `enabled: !!domainCode && !!domains`.

## User-visible effect

Clear and Save work during a survey. The domain picker locks from Start until Clear, Submit or Start over (the
intended behaviour). Nothing here is permanent: Clear only resets the screen; the saved draft stays on the server
and comes back through the Resume banner.

## Verification

- Web `tsc` diffed against the clean-tree baseline (62 pre-existing errors).
- Live browser pass, after the user approves one: cold `/?domain=X` load; Start → answer → Save → Clear →
  Resume; Submit, then switch domain; Resume from My Assessments (`?resume=1`).
- Then merge to `main`, deploy to UAT and prod (each with the user's go-ahead).
