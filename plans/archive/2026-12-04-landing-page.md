# Public landing page, public docs, light default theme

**Status:** done (shipped upstream; live via [2026-12-09-sync-upstream-landing.md](2026-12-09-sync-upstream-landing.md))
**Branch:** `feat/landing-page`
**Why:** the IT director will present WCA at an ASLM conference. Visitors to the URL should land on a page that explains
the tool, not on a login screen.

## Scope

1. **Landing page at `/` for signed-out visitors.** Signed-in users still get the app at `/`, as today.
2. **Sign-in in the header (top right)** on the landing page: username, password, Sign in, all inline. Below `md`
   width it collapses to a "Sign in" button that links to `/login`. It reuses the auth store's login and the
   forced password change exactly as the current form does.
3. **`/login` stays as a standalone page.** Deep links to app pages (e.g. `/reports`) while signed out still
   show the login page in place, as now.
   - The left half becomes `nphl-hq.jpg` (NPHL Block A, MOH signage), from `labmapping-dashboard/public`, with EXIF
     stripped.
   - It calls `checkAuth` itself and redirects to `/` when already signed in.
   - The dead "Terms" and "Privacy" links (both point at `/`) are removed.
4. **Shared public header:** wordmark, then *Overview · Capabilities · Docs* (user, 2026-12-04: no Developers or
   Overview PDF links, to keep it uncrowded), then the theme toggle and sign-in. The theme toggle must stay in place
   at every width; the mockup misplaced it when narrowed.
5. **Docs are public.** `/docs` signed out renders in the public shell (header and footer). Signed in, it keeps the
   app sidebar.
   - Routing stays low-churn: the existing auth gate lets an allowlist of public paths (`/`, `/docs`) through to a
     public shell.
6. **Docs use the configured org labels.** The markdown gets tokens (`{{level1}}`, `{{level2}}`, `{{level1s}}`,
   `{{level2s}}`, plus lower-case forms). The renderer fills them from `useConfigStore().labels`, which comes from
   the public `/api/v1/config`, so Kenya reads County / Sub-county.
   - Identifiers stay unchanged (`/reports/districts/:id`, `district_codes`, role codes), per the DECISIONS rule
     on org labels.
7. **Docs: "For developers" section,** clearly marked. Prerequisites (Node, pnpm, Docker), clone, `pnpm install`,
   env vars (incl. `ORG_LEVEL*_LABEL`, `VITE_BASE_URL`), `pnpm dev`, Docker Compose run, first sign-in.
8. **Light is the default theme.**
   - Changes: the inline script in `index.html` and the `matchMedia` fallback in `lib/theme.ts`, plus
     `color-scheme: light` under `.light` so native inputs and scrollbars match.
   - The landing header gets the existing sun/moon `ModeToggle`.
   - **User-visible:** existing users who never picked a theme and run OS dark mode flip to light. Recovery is one
     click on the toggle, which is remembered.
9. **Overview PDF** moved into the repo at `apps/web/public/files/wca-overview.pdf` (not `public/docs/`: nginx's `try_files $uri/` would match the folder on a `/docs` refresh) and linked from the nav, the
   hero and the footer.
10. **Demo data and screenshots.** A scratch local DB only (never UAT or prod), with the API run with
    `ORG_LEVEL1_LABEL=County ORG_LEVEL2_LABEL=Sub-county`.
    - Real Kenyan county names, generic facility names and fictional people.
    - Non-test org units, ≥3 respondents per unit shown, submissions approved.
    - Captured as admin in light theme. Saved to `apps/web/public/landing/*.png`.
11. **Landing copy** goes in a new `landing.json` i18n namespace, English only for now; pt/sw fall back to English.
    A follow-up TODO covers the translation. `common.json` is not touched.

Not in scope: changing the product name in the app shell, translations of the landing copy, analytics.

## Layout

Mockup A (product split), chosen by the user on 2026-12-04. The mockup's HTML is in `temp/landing-mockups/mockup-a.html`.

## Product name (confirmed by the user, 2026-12-04)

Hero headline: **Workforce Competency Assessment**, with the eyebrow "Laboratory workforce competencies".
"WCA" is used in the nav wordmark. The PDF's full name ("Laboratory Workforce Competencies Assessment Tool") goes in
the About copy. Getting-started's stale "LabWorkforce" becomes the same name.

## Sections and copy

1. **Hero.**
   - Eyebrow: *Laboratory workforce competencies*.
   - H1: *Workforce Competency Assessment*.
   - Lede: *Find the gaps in your laboratory workforce's knowledge, skills and abilities, and plan the training that
     closes them, from a single facility up to the whole country.*
   - CTAs: **Read the docs**, **Download the overview (PDF)**.
   - Visual: national report screenshot.
2. **Numbers strip:** *15 assessment domains · 117 competencies · 511 sub-competencies · 3 languages (English,
   Kiswahili, Português)*.
3. **About** (`#overview`): *An online assessment for laboratory and informatics personnel. Staff rate themselves
   against a structured competency framework; supervisors review the results; managers see where the gaps are, by
   facility, sub-county, county and nationally, so training goes where it is needed most.*
4. **How it works:** four steps.
   1. **Set up your organisation.** *Import counties, sub-counties, facilities, departments and users from one Excel
      workbook, with a full preview before anything is saved.*
   2. **Staff self-assess.** *Each person rates every competency on a four-level scale, from Beginner to Expert.
      Progress saves automatically, so an interrupted assessment can be resumed.*
   3. **Supervisors review.** *Facility admins and coordinators approve or return each submission, so reports count
      only validated results.*
   4. **See the gaps.** *Reports roll up from each individual to the national level, with drill-down at every step.*
5. **Capabilities** (`#capabilities`): six cards.
   - **Structured framework:** *15 domains across General, Cross-cutting Technical and Specialized areas, kept up to
     date from an Excel catalogue.*
   - **Drill-down reports:** *National → county → sub-county → facility → department → individual, with radar charts
     of each person's strengths and gaps.*
   - **Role-based access:** *Six roles, each scoped to its own part of the organisation. Coordinators see summaries;
     units with fewer than three respondents are hidden to protect privacy.*
   - **Review workflow:** *Approve or reject with notes; only approved assessments count towards reports.*
   - **Exports:** *Download any report as PDF, Excel or CSV for briefings and planning.*
   - **Multilingual:** *English, Kiswahili and Português, with light and dark themes.*
6. **Assessment scope:** three columns, with domain chips under each.
   - **General:** QMS, Workforce Training, Emergency Management & Response, Communication, Security, Management &
     Leadership, Ethics.
   - **Cross-cutting technical:** General Laboratory Practice, Safety, Surveillance, Informatics.
   - **Specialized:** Microbiology, Chemistry, Bioinformatics, Research.
7. **What it helps you do** (objectives, from the PDF):
   - Identify training needs at organisational and individual level.
   - Set clear performance expectations for staff.
   - Assess individual performance.
   - Strengthen quality improvement and workforce planning.
   - Develop standardized position descriptions.
8. **Screenshots:** survey, individual report (radar), reviews queue.
9. **Closing CTA band** (user, 2026-12-04), left half **Try out the tool**: a *Try it* button reveals a demo username
   and password, each with a copy button, plus *Open the demo* (opens https://labworkforce.online/ in a new tab).
   Right half unchanged: *Setting it up for your country?* [Read the docs] [Developer guide].
   **Demo account** (user, 2026-12-04): a facility admin in the test sandbox county. The user supplies the credentials;
   until then the page uses placeholders `labuser` / `labpw`. Swap them in before deploying.
10. **Footer:**
    - MOH Kenya, APHL and CDC logos.
    - The CDC funding acknowledgement word for word from the PDF: *"This project was 100% funded with federal funds,
      supported by Cooperative Agreement #NU2HGH000080 from the US Centers for Disease Control and Prevention (CDC).
      Its contents are solely the responsibility of the authors and do not necessarily represent the official views
      of CDC."*
    - Contact: *Hewan Moges, informatics specialist, Global Health, APHL, hewan.moges@aphl.org*.
    - Links: Docs, Overview PDF.

## Parallel tracks

- **D (main thread):** the router, public shell and header, landing page, `/login` changes, light default and the
  DocsPage public/app shell.
- **A (subagent, own worktree):** docs content only. Label tokens in the markdown plus their substitution in the
  renderer, the developer section, and the "LabWorkforce" name fix. It does not touch `main.tsx` or the layout.
- **B (subagent, own worktree):** demo data and screenshots, under the constraints in item 10. Afterwards it removes
  the scratch DB, scripts and dev servers (killed by PID).

## Checks

- Web `tsc` diffed against the clean baseline (62 pre-existing errors), plus the build.
- Confirm nginx serves the new SPA routes and the PDF under the subpath (`/wca`).
- Live pass on sign-off: signed out (landing, header sign-in good/bad credentials, `/login`, `/docs`, deep link →
  login), signed in (`/` and `/docs` in the app shell), theme toggle, mobile width.

## Hard-to-reverse

None. The theme default change is the only user-visible change for existing users (see item 8).
