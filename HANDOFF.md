# Handoff

<!-- Rules: ~/.claude/doc-system.md. Overwritten each session, never appended. ≤50 lines. -->
_Updated: 2026-12-04_

## Last session

2026-12-04: ran the live test pass for [plans/2026-12-04-landing-page.md](plans/2026-12-04-landing-page.md) on
`feat/landing-page` (Vite dev and nginx under `/wca`), then deployed the branch to UAT. **The user found the public
pages don't scroll** (only the header anchor links move the page). The test pass missed it: it showed `scrollY`=0,
no scrolling element and blank full-page shots, and those were written off as a capture artifact.

## In progress

Plan stays `in-progress`. **UAT runs `feat/landing-page` (`b9ca3b0`), not `main`** (deployed 2026-12-04 for the
user to review; the user said don't merge into `main` yet). Waiting on the user's UAT feedback and the real demo
credentials (TODO → Now). Prod and `main` are unchanged.

## Next

1. **First: fix "public pages don't scroll" (user, 2026-12-04). Check UAT yourself** (https://wca.ken-info.org/,
   `/docs`). Reproduce with Playwright `mouse.wheel` / `keyboard.press("PageDown")`, then read `scrollY` and the
   `overflow` of `html`, `body` and `#root`. Not from CSS files (grepped); suspect a JS scroll lock on `body`
   (e.g. a Radix/react-remove-scroll lock, or `LandingPage.tsx` / the app shell setting overflow) or a fixed-height
   ancestor. Fix → re-test with *real* wheel/keyboard scrolling on desktop and mobile → redeploy the branch to UAT.
2. Get the real sandbox facility-admin credentials from the user, swap them into `public-paths.ts` and commit.
3. Optional polish to raise with the user: `survey.png` shows only 1 answer, and `reviews.png` clips its last row.
   Retaking them needs the demo DB rebuilt. Also the image-size item in TODO → Later.
4. Once the user signs off UAT: merge `feat/landing-page` into `main`, switch UAT back to `main` (`git checkout main
   && git pull`), deploy prod with the user's go-ahead, then mark the plan `done`, archive it and delete the branch.

## Gotchas

- UAT's admin no longer uses the seed password. For API checks, stop `wca-api`, insert a temp admin with
  `sqlite3` into the `aphl-wca2_api_data` volume (sql.js holds the DB in memory: never write it live), start, and delete after.
- Local live testing: start the API with a scratch `DB_PATH` (it seeds admin/`APHLwca2024`, first-login password
  change), and Vite with `MSYS_NO_PATHCONV=1 VITE_API_URL=/api/v1`. `TaskStop` on those shells leaves node running:
  kill the PIDs on :3000/:5573.
- Subpath nginx test: `docker build -f nginx/Dockerfile --build-arg VITE_BASE_URL=/wca/ --build-arg VITE_API_URL=/wca/api/v1`,
  run with `-e TLS_MODE=external -e BASE_PATH=/wca --add-host api:host-gateway -p 8066:80`. Bare `/wca` 404s
  (pre-existing, no redirect to `/wca/`).
- Test scrolling with real input (`mouse.wheel`, PageDown), never `scrollIntoView()`: that moves content even when
  the page can't scroll, which is how the no-scroll bug passed the test pass.
- Web `tsc` has 62 pre-existing errors: run `npx tsc --noEmit -p tsconfig.app.json` and diff against a
  clean-tree baseline (`git stash`).
- pt/sw `common.json` contain duplicate keys: never JSON round-trip them; insert text.
- Repo files are CRLF: scripted replacements must normalise `\r\n` (or use Edit).
- Git Bash mangles `/wca`-style args (docker `-e`, curl `-w`, `VITE_API_URL`): `export MSYS_NO_PATHCONV=1`.
- PowerShell → ssh: send multi-line scripts base64-encoded (`echo <b64> | base64 -d | bash`).
