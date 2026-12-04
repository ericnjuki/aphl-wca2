# Handoff

<!-- Rules: ~/.claude/doc-system.md. Overwritten each session, never appended. ≤50 lines. -->
_Updated: 2026-12-04_

## Last session

2026-12-04: scoped the public landing page for the IT director's ASLM conference demo. Plan drafted in
[plans/2026-12-04-landing-page.md](plans/2026-12-04-landing-page.md). Three HTML mockups are in
`temp/landing-mockups/mockup-{a,b,c}.html` (gitignored), each with a switcher and a theme toggle. The overview PDF
was moved to `apps/web/public/docs/wca-overview.pdf`.

## In progress

Branch `feat/landing-page`, awaiting the user's sign-off on the plan, a mockup pick (A product split, B photo-led,
C lean walkthrough) and the product name in the plan's "Product name" section. No app code is written yet.

## Next

1. Get sign-off, set the plan to `signed-off`, then run the tracks in parallel: A (docs content subagent) and B
   (demo data and screenshots subagent). Their prompts must carry the constraints in plan items 6, 7 and 10. Then D
   on the main thread.
2. Email (account created / password reset) waits on the user picking a mail provider (see TODO → Now).

## Gotchas

- UAT's admin no longer uses the seed password. For API checks, stop `wca-api`, insert a temp admin with
  `sqlite3` into the `aphl-wca2_api_data` volume (sql.js holds the DB in memory: never write it live), start, and delete after.
- Local live testing: `apps/web` has no `.env`, so `VITE_API_URL` defaults to `http://localhost:3000`
  and sessions break (cross-site cookie). Start Vite with `MSYS_NO_PATHCONV=1 VITE_API_URL=/api/v1`.
  Use a scratch `DB_PATH` (local `data/workforce.db` is empty: admin only).
- Web `tsc` has 62 pre-existing errors: run `npx tsc --noEmit -p tsconfig.app.json` and diff against a
  clean-tree baseline (`git stash`).
- pt/sw `common.json` contain duplicate keys: never JSON round-trip them; insert text.
- Repo files are CRLF: scripted replacements must normalise `\r\n` (or use Edit).
- Git Bash mangles `/wca`-style args (docker `-e`, curl `-w`, `VITE_API_URL`): `export MSYS_NO_PATHCONV=1`.
- PowerShell → ssh: send multi-line scripts base64-encoded (`echo <b64> | base64 -d | bash`).
