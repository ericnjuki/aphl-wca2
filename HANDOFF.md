# Handoff

<!-- Rules: ~/.claude/doc-system.md. Overwritten each session, never appended. ≤50 lines. -->
_Updated: 2026-12-01_

## Last session

2026-12-01: moved this clone, GitHub and both servers onto the rewritten history (Claude trailers gone).
Deployed the role model to prod (migration 12 applied; the one `monitor` user became county coordinator
for Kajiado; County/Sub-county labels in `.env`; backup `~/backups/wca2-api_data-pre-role-model-20261201-065914.tgz`
and `.env` copy beside it). Plan archived; `feat/role-model` merged into `main`, which UAT and prod now run.
Decided: admins don't take assessments, no self-review (DECISIONS); testing on prod waits for test org units.

## In progress

Nothing.

## Next

1. Plan the test org units (TODO.md → Now): get the approach approved, then a draft plan.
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
