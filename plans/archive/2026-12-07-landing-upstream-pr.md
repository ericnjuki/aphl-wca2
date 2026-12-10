# Landing page as an upstream PR, with demo logins on /login

**Status:** superseded by 2026-12-09-sync-upstream-landing.md
**Started:** 2026-12-07
**Builds on:** [2026-12-04-landing-page.md](2026-12-04-landing-page.md), [2026-12-07-demo-accounts.md](2026-12-07-demo-accounts.md)

## Why

Team feedback (2026-12-07): the landing page goes to upstream (`APHL-Global-Health/workforce-competency`) as its own PR,
for international audiences, and labworkforce.online is the demo for ASLM (until ~2026-12-11). Visitors reach the
app through a button, and `/login` lists the demo logins in plain text.

## Changes to the landing page (user, 2026-12-07)

1. **Footer:** remove the Kenya MOH and CDC logos (APHL stays). The CDC funding acknowledgement text stays. Contact
   becomes *APHL Global Health, globalhealth.informatics@aphl.org*.
2. **Header:** the inline sign-in form (and its narrow-width "Sign in" button) becomes one **Access the tool** button → `/login`.
3. **Closing CTA band:** the *Try it* reveal and copy buttons go; it becomes a **Try the tool** button → `/login`.
   The right half (docs, developer guide) is unchanged.
4. **`/login`:** the NPHL photo goes and the left half goes back to upstream's animated squares (`Squares`).
   **Below the form**, a "Demo logins" box lists, in plain text: `admin` / (labworkforce.online's admin password, given by the user 2026-12-07), `staff` / `LabDemo2026`,
   `monitor` / `LabDemo2026`, each with a one-line role note.
   - Shown **only when `window.location.hostname` is `labworkforce.online`** (or `www.`). Every other install
     (our UAT/prod included) never shows it. The logins are committed in source.
5. **Numbers strip:** checked against labworkforce.online on 2026-12-07 (15 domains, Safety stored as 5 parts;
   122 competencies; 511 sub-competencies). 117 → **122**; the rest is unchanged.
6. Screenshots stay as they are. Light default theme and the hidden language picker stay.

## Upstream PR (`feat/landing-upstream`, cut from `origin/main`)

- Own worktree `../wca-landing-upstream` (`../wca-upstream` holds `test/demo-upstream`). Code only, no fork docs.
- Brings over: public shell, header, footer, landing page, `/login` page, public `/docs` shell, scroll fix, the
  light default, the hidden language picker, the overview PDF (`public/files/`), landing images, `landing.json`, and the
  items above.
- Left out or adapted, because upstream lacks the fork's features:
  - Docs label tokens (`fill-labels`, `{{level1}}`…): upstream has no configurable org labels. Upstream docs keep Region/District.
  - `developers.md`: the `ORG_LEVEL*_LABEL` rows and paragraph are removed.
  - Landing copy written for the fork's six roles is rewritten for upstream's three: *admins approve or return each
    submission*; *Three roles: admins, staff and monitors. Monitors see summary reports for their assigned
    regions; groups of fewer than three are hidden to protect privacy.*
- Checks: web `tsc` diffed against a fresh baseline on clean `origin/main`, the build, then a local live pass on
  the upstream branch (Playwright): landing, both buttons → `/login`, sign-in, `/docs` signed out/in, theme, mobile width.
  The demo box is checked by mapping `labworkforce.online` to localhost in the test browser
  (`--host-resolver-rules`), plus confirming it's absent on `localhost`.

## Our fork (`feat/landing-page`)

Same items 1 to 5 as code-only commits, so UAT shows them (redeploy UAT after checks; prod and `main` unchanged).
On the fork the `/docs` label tokens stay.

## Demo accounts (PR A, PR B)

Run the pending local live check from the demo-accounts plan (step 1). UAT second stack (its step 2) is skipped for time.
Then open **PR A** (`PASSWORD_LOCKED_USERS`) and **PR B** (`DEMO_DATA=seed`) upstream alongside the landing PR.

## Then

- Open the three PRs on upstream and give the user the links, plus a note for Freddie: merge all three, set
  `DEMO_DATA=seed` and `PASSWORD_LOCKED_USERS=admin,staff,monitor`, rebuild and restart.
- Once live: check the three logins and the landing page on labworkforce.online.

## Hard-to-reverse

- **The admin password is published.** Without PR A live, any visitor can change it and lock everyone out.
  Recovery: Freddie resets it on the server. With PR A and `admin` in `PASSWORD_LOCKED_USERS`, changes are refused.
  A visitor signed in as admin can still edit setup, users and data. Recovery for the demo data: restart with
  `DEMO_DATA=remove` and then `seed`. Setup changes have no undo.
- Remove the demo box (and the env vars) after ASLM: a follow-up PR.
