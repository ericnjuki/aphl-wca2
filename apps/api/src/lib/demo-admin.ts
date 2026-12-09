// Shared admin login for demos and presentations.
//
//   DEMO_ADMIN_USERNAME=demo-admin
//   DEMO_ADMIN_PASSWORD=...
//
// When both are set, startup makes sure that account exists as an enabled
// admin with that password (creating it, or repairing it if someone changed
// it), and the login page lists it. It is a real user, so it shows on the
// Users page like any other account.
//
// Everyone who sees the login page can sign in with it, so the account
// itself is protected: its password can't be changed or reset, and it can't
// be edited, demoted or disabled (from the Users page or the setup workbook
// import). Otherwise the first visitor could lock everyone else out. Unset
// both variables to turn it off; the account then stays as an ordinary user.

import bcrypt from 'bcryptjs';
import env from '../config/env';
import { query, execute } from '../db/database';

export interface DemoLogin { role: string; username: string; password: string }

/** The configured demo admin, or null when DEMO_ADMIN_USERNAME / _PASSWORD aren't both set. */
export function demoAdminConfig(): { username: string; password: string } | null {
  const { username, password } = env.demoAdmin;
  return username && password ? { username, password } : null;
}

/** True for the demo admin account (matched by username, case-insensitively). */
export function isDemoAdminName(userName: string | null | undefined): boolean {
  const cfg = demoAdminConfig();
  return !!cfg && !!userName && userName.toLowerCase() === cfg.username.toLowerCase();
}

/** True when the user with this id is the demo admin account. */
export function isDemoAdminId(id: number): boolean {
  if (!demoAdminConfig()) return false;
  const [row] = query<{ user_name: string }>('SELECT user_name FROM users WHERE id = ?', [id]);
  return isDemoAdminName(row?.user_name);
}

/** Message for refused changes to the demo admin. */
export const DEMO_ADMIN_PROTECTED = 'The demo admin account can\'t be changed';

/**
 * Create the demo admin if it is missing, or put it back the way it should be
 * (admin, enabled, no forced password change, the configured password).
 * Never throws: a problem is logged and the server starts anyway.
 */
export async function ensureDemoAdmin(): Promise<void> {
  const cfg = demoAdminConfig();
  if (!cfg) return;
  try {
    const [user] = query<{ id: number; password: string; role: string; is_enabled: number; is_first_login: number }>(
      'SELECT id, password, role, is_enabled, is_first_login FROM users WHERE user_name = ? COLLATE NOCASE',
      [cfg.username],
    );

    if (!user) {
      const hash = await bcrypt.hash(cfg.password, 12);
      const slug = cfg.username.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      execute(
        `INSERT INTO users (email, first_name, last_name, national_id, id_type, user_name, password, role,
           is_first_login, is_enabled)
         VALUES (?, 'Demo', 'Admin', ?, 'demo', ?, ?, 'admin', 0, 1)`,
        [`${slug}@demo.invalid`, `DEMO-${slug.toUpperCase()}`, cfg.username, hash],
      );
      console.log(`[demo] created demo admin '${cfg.username}'`);
      return;
    }

    const passwordOk = await bcrypt.compare(cfg.password, user.password);
    if (passwordOk && user.role === 'admin' && user.is_enabled && !user.is_first_login) {
      console.log(`[demo] demo admin '${cfg.username}' ready`);
      return;
    }
    const hash = passwordOk ? user.password : await bcrypt.hash(cfg.password, 12);
    execute(
      `UPDATE users SET password = ?, role = 'admin', is_enabled = 1, is_first_login = 0, temp_password = NULL,
         updated_at = datetime('now') WHERE id = ?`,
      [hash, user.id],
    );
    console.log(`[demo] repaired demo admin '${cfg.username}'`);
  } catch (err) {
    console.error('[demo] demo admin setup failed, server starting without it:', err);
  }
}
