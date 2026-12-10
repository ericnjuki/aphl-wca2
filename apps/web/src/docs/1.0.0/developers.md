# For developers

> **This page is for developers and implementers** who are setting up Workforce Competency Assessment (WCA) for their own country or organisation. If you only use the app, you can skip it.

WCA is a pnpm/turbo monorepo: `apps/web` (React + Vite) and `apps/api` (Express + SQLite via sql.js). In production it runs as three Docker Compose services: the API, nginx (which serves the web build and proxies `/api`), and certbot (optional, for Let's Encrypt certificates).

## Prerequisites

- **Node.js 20 or newer** and **pnpm** (the repo pins `pnpm@10.15.1` in `package.json`; `corepack enable` will pick it up).
- **Docker** with the Compose plugin, for running the production stack.
- Git.

## Get the code

```bash
git clone <repository-url>
cd workforce-competency
pnpm install
```

## Configuration

The API reads its settings from environment variables (see `apps/api/src/config/env.ts`). For local development, copy `apps/api/.env.example` to `apps/api/.env` and edit it. Every variable has a default, so the file is optional in development.

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | API port. |
| `NODE_ENV` | `development` | Set to `production` in deployments. |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated list of browser origins the API accepts. |
| `DB_PATH` | `./data/workforce.db` | Location of the SQLite database file. |
| `SESSION_SECRET` | `change-me-in-production` | Secret used to sign sessions. **Always set your own** in production (the Docker setup refuses to start without it). |
| `SESSION_MAX_AGE_MS` | `28800000` (8 hours) | Session lifetime. |
| `SESSION_COOKIE_SECURE` | secure in production, not in development | Set to `false` only while serving production over plain HTTP; set to `true` once HTTPS is in place. |
| `TRUST_PROXY` | `0` | Number of proxy hops in front of the API (1 behind nginx). |
| `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX` | `60000`, `100` | Rate limiting. |
| `ORG_LEVEL1_LABEL`, `ORG_LEVEL2_LABEL` | `Region`, `District` | What the two organisation levels above facilities are called, e.g. `County` and `Sub-county`. |
| `ORG_LEVEL1_LABEL_PLURAL`, `ORG_LEVEL2_LABEL_PLURAL` | singular + "s" ("y" becomes "ies") | Set only when the automatic plural is wrong. |

### Naming the organisation levels

`ORG_LEVEL1_LABEL` and `ORG_LEVEL2_LABEL` change the words people see: screens, role names, messages and this documentation. Identifiers such as URLs, workbook tab names and column keys keep their original names (`region`, `district`) so imports and links stay stable. The web app reads the labels at startup from the public `GET /api/v1/config` endpoint.

### Web build setting

`VITE_BASE_URL` is a build-time setting for the web app. It is the path the site is served under (default `/`). Set it only if you serve the site under a subpath; the Docker setup derives it from `BASE_PATH` (below). The public website (landing page, `/docs`) lives at that path and the application itself under `wca/` below it, so by default the app is at `/wca/`; signed out, it shows the login form there. `VITE_APP_PATH` (build-time, default `wca`; `APP_PATH` in the Docker `.env`) changes that path segment, e.g. `tool` puts the app at `/tool/`. Old links to app pages at the root (for example `/reports/...`) and `/login` redirect to the app path. The API address used by the browser is `VITE_API_URL` (the dev server and Docker build set it to a relative `/api/v1`).

## Run it locally

```bash
pnpm dev
```

This starts the API (default port 3000) and the web dev server at `http://localhost:5573` (website) and `http://localhost:5573/wca/` (app), which proxies `/api` to the API. You can also start them separately with `pnpm dev:api` and `pnpm dev:web`. Other useful scripts from the root `package.json`: `pnpm build`, `pnpm typecheck`, `pnpm lint`.

On first start the API creates the database at `DB_PATH` and seeds the assessment catalogue and a built-in admin account.

## Run with Docker Compose

The root `docker-compose.yml` builds and runs the API and nginx (plus certbot). Settings come from a `.env` file in the repository root. The easiest way to create it is the guided script, which asks for the values, writes `.env`, and offers to run Compose for you:

```bash
pnpm run deploy
```

To do it by hand, copy `.env.docker.example` to `.env`, fill it in (at minimum `SESSION_SECRET`), then:

```bash
docker compose up -d --build
```

Main variables in the root `.env` (all documented in `.env.docker.example`):

| Variable | Purpose |
|---|---|
| `SESSION_SECRET` | Required. Generate a long random value. |
| `DOMAIN`, `DOMAIN_ALIASES`, `LETSENCRYPT_EMAIL` | Public host name(s) and the contact address for Let's Encrypt. Leave `DOMAIN` empty to serve plain HTTP only. |
| `CORS_ORIGINS` | The exact origin(s) people use in the browser, e.g. `https://your-domain`. |
| `SESSION_COOKIE_SECURE` | Keep `false` while HTTP-only; set `true` once HTTPS works. |
| `BASE_PATH`, `ROOT_REDIRECT_URL` | Optional: serve the site under a subpath (for example `/wca`), with the app under `APP_PATH` below it. `BASE_PATH` is baked into the web build (as `VITE_BASE_URL`), so changing it needs `docker compose up -d --build`. With `BASE_PATH` set, `ROOT_REDIRECT_URL` 301-redirects every other path on the host there. |
| `APP_PATH` | Optional: the path segment of the app below the website (default `wca`), baked into the build like `BASE_PATH`. |
| `ORG_LEVEL1_LABEL`, `ORG_LEVEL2_LABEL` (and `_PLURAL`) | Organisation-level names, as above. |
| `SESSION_MAX_AGE_MS`, `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX` | Session lifetime and rate limiting. |

The database lives in the `api_data` Docker volume, so it survives rebuilds.

If another reverse proxy on the host already terminates TLS, use the overlay instead, which serves plain HTTP on one host port (`APP_PORT`, default 8888) and does not start certbot:

```bash
docker compose -f docker-compose.yml -f docker-compose.external.yml up -d --build
```

In that mode set `TLS_MODE=external`, `CORS_ORIGINS` to the public `https://` origin and `SESSION_COOKIE_SECURE=true`; the proxy must send `X-Forwarded-Proto`.

### Demo deployments

For a demo or a presentation you can let visitors sign in without accounts of their own. The login page then shows the demo logins under the form; on any other install it is a normal login page.

| Variable | Purpose |
|---|---|
| `DEMO_ADMIN_USERNAME`, `DEMO_ADMIN_PASSWORD` | A shared admin login. With both set, startup creates this admin (or puts it back if it was changed), and it is listed on the Users page. Its password can't be changed or reset, and it can't be edited, demoted or disabled, so one visitor can't lock the others out. |
| `DEMO_DATA` | `seed` adds a sample Test Region with staff, assessments and two more demo logins (`staff` and `monitor`); `remove` deletes all of it again. |
| `PASSWORD_LOCKED_USERS` | Other usernames whose password can't be changed, e.g. `staff,monitor` with `DEMO_DATA=seed`. |

Anyone who can see the login page gets full admin rights with the demo admin, so never set it on an install with real data. To end the demo, empty the variables and restart: the logins disappear from the login page and the account becomes an ordinary user that you can disable.

## First sign-in

The first time the API starts on an empty database it creates an administrator account. Its username and initial password are defined in `apps/api/src/db/seed.ts`. Sign in with it, set your own password when prompted, and then:

1. Open **Setup** and import your country workbook (see the **Setup** page of these docs).
2. Make sure your own admin account is kept on the **Users** tab of the import, so it is not disabled.
3. Hand out the generated credentials to your users.

Because the seeded credentials are in the public source code, change the admin password straight away on any server that is reachable from the internet.
