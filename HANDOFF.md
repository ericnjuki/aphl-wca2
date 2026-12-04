# Handoff

<!-- Rules: ~/.claude/doc-system.md. Overwritten each session, never appended. ≤50 lines. -->
_Updated: 2026-12-04_

## Last session

2026-12-04: fixed "public pages don't scroll" (`931e5f8`: upstream `html, body { overflow: hidden }` in
`public/css/index.css`, now unlocked via `html:has(.public-shell)`; see DECISIONS → Gotchas). Verified with real
wheel/PageDown/End/touch on dev and on UAT; the signed-in app frame stays locked. Redeployed the branch to UAT.

## In progress

Plan [plans/2026-12-04-landing-page.md](plans/2026-12-04-landing-page.md) stays `in-progress`. **UAT runs
`feat/landing-page` (`931e5f8`), not `main`** (for the user's review; the user said don't merge into `main` yet).
Waiting on the user's UAT feedback and the real demo credentials (TODO → Now). Prod and `main` are unchanged.

## Next

1. Get the real sandbox facility-admin credentials from the user, swap them into `public-paths.ts` and commit.
2. Optional polish to raise with the user: `survey.png` shows only 1 answer, and `reviews.png` clips its last row.
   Retaking them needs the demo DB rebuilt. Also the image-size item in TODO → Later.
3. Once the user signs off UAT: merge `feat/landing-page` into `main`, switch UAT back to `main` (`git checkout main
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
- Web `tsc` has 62 pre-existing errors: run `npx tsc --noEmit -p tsconfig.app.json` and diff against a
  clean-tree baseline (`git stash`).
- pt/sw `common.json` contain duplicate keys: never JSON round-trip them; insert text.
- Repo files are CRLF: scripted replacements must normalise `\r\n` (or use Edit).
- Git Bash mangles `/wca`-style args (docker `-e`, curl `-w`, `VITE_API_URL`): `export MSYS_NO_PATHCONV=1`.
- PowerShell → ssh: send multi-line scripts base64-encoded (`echo <b64> | base64 -d | bash`).
