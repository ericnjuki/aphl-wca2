import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../../.env') });

/** "County" → "Counties", "District" → "Districts". Override with *_LABEL_PLURAL when wrong. */
export function pluralise(word: string): string {
  return /[^aeiou]y$/i.test(word) ? `${word.slice(0, -1)}ies` : `${word}s`;
}

// Display names for the two org levels above facilities (DB: regions, districts).
// Per deployment, e.g. ORG_LEVEL1_LABEL=County, ORG_LEVEL2_LABEL=Sub-county.
function levelLabel(prefix: string, fallback: string): { singular: string; plural: string } {
  const singular = process.env[`${prefix}_LABEL`]?.trim() || fallback;
  return { singular, plural: process.env[`${prefix}_LABEL_PLURAL`]?.trim() || pluralise(singular) };
}

const env = {
  port: parseInt(process.env.PORT ?? '3000', 10),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isDev: (process.env.NODE_ENV ?? 'development') === 'development',

  corsOrigins: (process.env.CORS_ORIGINS ?? 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((s) => s.trim()),

  dbPath: path.resolve(process.env.DB_PATH ?? './data/workforce.db'),

  // Demo data for a public demo site: 'seed' adds it at startup, 'remove'
  // deletes it, unset does nothing. See src/db/demo-data.ts.
  demoData: process.env.DEMO_DATA ?? '',

  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS ?? '60000', 10),
    max: parseInt(process.env.RATE_LIMIT_MAX ?? '100', 10),
  },

  session: {
    secret: process.env.SESSION_SECRET ?? 'change-me-in-production',
    maxAgeMs: parseInt(process.env.SESSION_MAX_AGE_MS ?? String(8 * 60 * 60 * 1000), 10), // 8 h
    // Override the cookie `Secure` flag explicitly. Needed when running in
    // `NODE_ENV=production` over plain HTTP (e.g. first Docker deploy before
    // TLS is wired up) — otherwise browsers drop the cookie and sessions
    // silently fail. Default: secure in production, insecure in dev.
    cookieSecure: process.env.SESSION_COOKIE_SECURE === undefined
      ? (process.env.NODE_ENV ?? 'development') !== 'development'
      : process.env.SESSION_COOKIE_SECURE === 'true',
  },

  // Number of proxy hops in front of the app (e.g. 1 when behind nginx).
  // 0 disables `trust proxy`. Feeds into Express's X-Forwarded-* handling
  // and express-rate-limit's client IP resolution.
  trustProxy: parseInt(process.env.TRUST_PROXY ?? '0', 10),

  orgLabels: {
    level1: levelLabel('ORG_LEVEL1', 'Region'),
    level2: levelLabel('ORG_LEVEL2', 'District'),
  },

  // Usernames whose password can't be changed by the user (e.g. shared demo
  // logins), comma-separated, matched case-insensitively. Empty by default.
  passwordLockedUsers: new Set(
    (process.env.PASSWORD_LOCKED_USERS ?? '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  ),

  // A shared admin login for demos and presentations, shown on the login
  // page. Both must be set to enable it; empty by default. The account is
  // created (or repaired) at startup and protected from changes; see
  // src/lib/demo-admin.ts.
  demoAdmin: {
    username: (process.env.DEMO_ADMIN_USERNAME ?? '').trim(),
    password: process.env.DEMO_ADMIN_PASSWORD ?? '',
  },
} as const;

export default env;
