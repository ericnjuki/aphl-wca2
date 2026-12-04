# Handoff

<!-- Rules: ~/.claude/doc-system.md. Overwritten each session, never appended. ≤50 lines. -->
_Updated: 2026-12-04_

## Last session

2026-12-04: built [plans/2026-12-04-landing-page.md](plans/2026-12-04-landing-page.md) on `feat/landing-page`. That covers
the light default, the public header, the landing page, `/login`, the public docs shell, the docs label tokens and
developer guide (track A), and the demo screenshots (track B). Both tracks are merged and their worktrees removed.
Web tsc is at 61 errors (baseline 62, no new ones), vitest passes 76/76, and the build is green.
The PDF moved to `public/files/`, because a `public/docs/` folder clashes with `/docs` under nginx's `try_files $uri/`.

## In progress

Plan status `in-progress`: the code is complete but **not yet live-tested**. No browser pass has been run yet.

## Next

1. **Run the live test pass. The user approved it on 2026-12-04, so don't ask again.** Cover the plan's Checks section:
   signed out, signed in, theme, mobile width, plus nginx serving `/wca/docs` on refresh and
   `/wca/files/wca-overview.pdf`. Use a scratch `DB_PATH`, `VITE_API_URL=/api/v1` and Playwright.
2. Screenshot polish to raise: `survey.png` shows only 1 answer, and `reviews.png` clips its last row. Retaking
   them needs the demo DB rebuilt, because the scratch DB was deleted.
3. Before deploy: the real demo credentials (TODO → Now). Then merge into `main` and deploy UAT, then prod, each with
   the user's go-ahead.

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
