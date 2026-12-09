import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { query, execute } from '../db/database';
import { requireAuth } from '../middleware/auth';
import { strictLimiter } from '../middleware/rateLimiter';
import { createError } from '../middleware/errorHandler';
import { withRegions } from '../lib/org';
import { userInTestFacility } from '../lib/test-org';
import env from '../config/env';
import { demoAdminConfig, isDemoAdminName, type DemoLogin } from '../lib/demo-admin';
import { DEMO_PASSWORD } from '../db/demo-data';

interface UserRow extends Record<string, unknown> {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  user_name: string;
  password: string;
  role: string;
  is_first_login: number; // SQLite stores booleans as 0/1
  is_enabled: number;
  national_id: string;
  id_type: string;
}

/**
 * Shared logins whose password stays fixed: anyone in PASSWORD_LOCKED_USERS,
 * and the demo admin (DEMO_ADMIN_USERNAME).
 */
function isPasswordLocked(user: UserRow): boolean {
  return env.passwordLockedUsers.has(user.user_name.toLowerCase()) || isDemoAdminName(user.user_name);
}

/** Strip sensitive fields before sending to the client. */
function sanitiseUser(user: UserRow) {
  const { password: _, ...safe } = user;
  return withRegions({
    ...safe,
    is_first_login: Boolean(user.is_first_login),
    is_enabled: Boolean(user.is_enabled),
    // Drives the test-only UI (one-click fill); the API enforces it separately.
    in_test_org: userInTestFacility(user.id),
  });
}

const router = Router();

// ── POST /auth/login ──────────────────────────────────────────────────────────
router.post(
  '/login',
  strictLimiter,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { login, password } = req.body as { login?: string; password?: string };

      if (!login || !password) {
        return next(createError('login and password are required', 400));
      }

      const [user] = query<UserRow>(
        'SELECT * FROM users WHERE (email = ? OR user_name = ?) AND is_enabled = TRUE',
        [login, login],
      );

      if (!user) {
        return next(createError('Invalid credentials', 401));
      }

      const valid = await bcrypt.compare(password, user.password);
      if (!valid) {
        return next(createError('Invalid credentials', 401));
      }

      // A locked account can't change its password, so it's never asked to
      // (e.g. after an admin reset, it keeps the temporary password).
      const requirePasswordChange = Boolean(user.is_first_login) && !isPasswordLocked(user);

      // Regenerate session to prevent session fixation.
      req.session.regenerate((err) => {
        if (err) return next(err);

        req.session.userId = user.id;
        req.session.requirePasswordChange = requirePasswordChange;

        req.session.save((saveErr) => {
          if (saveErr) return next(saveErr);

          res.json({
            user: sanitiseUser(user),
            requirePasswordChange,
          });
        });
      });
    } catch (err) {
      next(err);
    }
  },
);

// ── POST /auth/logout ─────────────────────────────────────────────────────────
router.post('/logout', requireAuth, (req: Request, res: Response, next: NextFunction) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('wca.sid');
    res.json({ message: 'Logged out' });
  });
});

// ── GET /auth/me ──────────────────────────────────────────────────────────────
router.get('/me', requireAuth, (req: Request, res: Response, next: NextFunction) => {
  try {
    const [user] = query<UserRow>('SELECT * FROM users WHERE id = ?', [req.session.userId!]);

    if (!user) return next(createError('User not found', 404));

    res.json({
      user: sanitiseUser(user),
      requirePasswordChange: req.session.requirePasswordChange ?? false,
    });
  } catch (err) {
    next(err);
  }
});

// ── POST /auth/change-password ────────────────────────────────────────────────
router.post(
  '/change-password',
  strictLimiter,
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const [self] = query<UserRow>('SELECT * FROM users WHERE id = ?', [req.session.userId!]);
      if (self && isPasswordLocked(self)) {
        return next(createError('Password changes are disabled for this account', 403));
      }

      const { current_password, new_password } = req.body as {
        current_password?: string;
        new_password?: string;
      };

      if (!current_password || !new_password) {
        return next(createError('current_password and new_password are required', 400));
      }

      if (new_password.length < 8) {
        return next(createError('new_password must be at least 8 characters', 400));
      }

      const [user] = query<UserRow>('SELECT * FROM users WHERE id = ?', [req.session.userId!]);

      if (!user) return next(createError('User not found', 404));

      // On first login the stored password is the temporary one — verify it.
      const valid = await bcrypt.compare(current_password, user.password);
      if (!valid) {
        return next(createError('Current password is incorrect', 401));
      }

      if (current_password === new_password) {
        return next(createError('New password must differ from the current password', 400));
      }

      const hashed = await bcrypt.hash(new_password, 12);

      const userId = req.session.userId!;
      execute(
        `UPDATE users
         SET password = ?, is_first_login = FALSE, temp_password = NULL, updated_at = datetime('now')
         WHERE id = ?`,
        [hashed, userId],
      );

      // Clear the flag on the current session.
      req.session.requirePasswordChange = false;

      req.session.save((err) => {
        if (err) return next(err);
        res.json({ message: 'Password updated successfully' });
      });
    } catch (err) {
      next(err);
    }
  },
);

/**
 * Public: the demo logins to show under the login form. Empty on a normal
 * install. The demo admin is listed when DEMO_ADMIN_USERNAME/PASSWORD are set;
 * the staff and monitor logins of DEMO_DATA=seed when they exist.
 */
router.get('/demo-logins', (_req: Request, res: Response, next: NextFunction) => {
  try {
    const logins: DemoLogin[] = [];
    const admin = demoAdminConfig();
    if (admin && query('SELECT 1 FROM users WHERE user_name = ? COLLATE NOCASE AND is_enabled = 1', [admin.username]).length) {
      logins.push({ role: 'admin', ...admin });
    }
    if (env.demoData.trim().toLowerCase() === 'seed') {
      for (const u of ['staff', 'monitor']) {
        if (query('SELECT 1 FROM users WHERE user_name = ? AND email = ?', [u, `${u}@demo.invalid`]).length) {
          logins.push({ role: u, username: u, password: DEMO_PASSWORD });
        }
      }
    }
    res.json({ logins });
  } catch (err) {
    next(err);
  }
});

export default router;
