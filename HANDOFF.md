# Handoff

<!-- Rules: ~/.claude/doc-system.md. Overwritten each session, never appended. ≤50 lines. -->
_Updated: 2026-12-01_

## Last session

2026-12-01: moved this clone onto the rewritten GitHub history (Claude trailers stripped; local
branches pushed; UAT and prod checkouts reset to the matching new commits, no rebuild). Assessed prod
data for the role-model deploy: 1 admin, 1 staff, 1 monitor (kajiado@gmail.com, 1 county → becomes county
coordinator), 3 approved + 1 in-progress staff assessments; nothing lost, staff lose area reports. Before that, 2026-11-13: role-model UI follow-ups (bf941da)
and UAT deploy (branch `feat/role-model` checked out on UAT; labels in `.env`; migration 12 applied;
volume backup `~/backups/wca2-api_data-pre-role-model-20261113-120500.tgz`). UAT had no `monitor` users.

## In progress

`plans/2026-11-12-role-model.md`: on UAT. Only the prod deploy remains (awaiting user's go-ahead).

## Next

1. With the user's go-ahead, deploy to prod the same way: back up the `api_data` volume, list
   `monitor` users (they need a new role), check out `feat/role-model`, add the two `ORG_LEVEL*`
   labels to `.env`, rebuild. Then mark the plan done and archive it.
2. Email plan (TODO.md).

## Gotchas

- Local live testing: `apps/web` has no `.env`, so `VITE_API_URL` defaults to `http://localhost:3000`
  and sessions break (cross-site cookie). Start Vite with `MSYS_NO_PATHCONV=1 VITE_API_URL=/api/v1`.
  Use a scratch `DB_PATH` (local `data/workforce.db` is empty: admin only). The fixture seeding script is not
  kept; rebuild from `test/helpers.ts` patterns if needed.
- Web `tsc` has 62 pre-existing errors (unused shadcn components missing deps, recharts types):
  run `npx tsc --noEmit -p tsconfig.app.json` and diff against a clean-tree baseline (`git stash`).
- pt/sw `common.json` contain duplicate keys: never JSON round-trip them; insert text.
- Repo files are CRLF: scripted replacements must normalise `\r\n` (or use Edit).
- Git Bash mangles `/wca`-style args (docker `-e`, curl `-w`, `VITE_API_URL`): `export MSYS_NO_PATHCONV=1`.
- PowerShell → ssh: send multi-line scripts base64-encoded (`echo <b64> | base64 -d | bash`).
