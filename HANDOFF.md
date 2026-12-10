# Handoff

<!-- Rules: ~/.claude/doc-system.md. Overwritten each session, never appended. ≤50 lines. -->
_Updated: 2026-12-10_

## Last session

2026-12-10: Carried the landing-branch leftovers onto `main` (`dac8413`, pushed): `/docs` org-label tokens
(`fill-labels.ts`), restored fork-only developer docs (ORG_LEVEL labels, BASE_PATH, external overlay), DECISIONS
(website/app split, scroll models, upstream history rewrite), 2 TODO items, 3 plans archived. Live `/docs` check passed.
Deleted `feat/landing-page` (`07c1f0f`) and `feat/landing-docs` (`414877e`).

## In progress

[plans/2026-12-09-sync-upstream-landing.md](plans/2026-12-09-sync-upstream-landing.md) step 8: only the redeploy of
`dac8413` is left (UAT, then prod), each waiting on the user's go-ahead.

## Next

1. Redeploy UAT, then prod, to `main` (`git pull` + rebuild with the external overlay). Check `/docs` (and `/wca/docs` on prod).
2. Then mark the sync plan `done`, archive it, delete its TODO Now item.

## Gotchas

- API demo-admin test can time out (5s) in a full parallel run; passes alone and on rerun.
- Vite's dev server rejects other hostnames: Playwright `page.route` forwards `labworkforce.online:<port>` to `localhost`.
- UAT's admin no longer uses the seed password. For API checks, stop `wca-api`, insert a temp admin with
  `sqlite3` into the `aphl-wca2_api_data` volume (sql.js holds the DB in memory: never write it live), start, and delete after.
- Local fork API: scratch `DB_PATH` seeds admin/`APHLwca2024` (first-login change); Vite with
  `MSYS_NO_PATHCONV=1 VITE_API_URL=/api/v1`.
- pt/sw `common.json` contain duplicate keys: never JSON round-trip them; insert text.
- Repo files are CRLF: scripted replacements must normalise `\r\n` (or use Edit).
- Git Bash mangles `/wca`-style args: `export MSYS_NO_PATHCONV=1`. PowerShell → ssh: send scripts base64-encoded.
