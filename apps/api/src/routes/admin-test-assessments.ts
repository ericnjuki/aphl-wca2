// Admin bulk delete of test assessments (plans/archive/2026-12-01-test-org-units.md →
// Admin bulk delete). Mounted under /admin/test-assessments, admin only.
//
// Lists every test assessment (any status) and hard-deletes a selection or all
// of them. Each id is re-checked server-side: ids that aren't test assessments
// are skipped and counted, never deleted.

import { Router, Request, Response, NextFunction } from 'express';
import { query } from '../db/database';
import { requireAdmin } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';
import { testAssessmentSql, deleteTestAssessments } from '../lib/test-org';

const router = Router();
router.use(requireAdmin);

router.get('/', (_req: Request, res: Response, next: NextFunction) => {
  try {
    const rows = query(
      `SELECT ua.id, ua.user_id,
              (u.first_name || ' ' || u.last_name) AS full_name, u.email,
              f.name AS facility_name,
              ua.domain_code, ua.domain_name, ua.status, ua.review_status,
              ua.started_at, ua.completed_at
       FROM user_assessments ua
       INNER JOIN users u ON u.id = ua.user_id
       LEFT JOIN facilities f ON f.id = u.facility_id
       WHERE ${testAssessmentSql('ua')}
       ORDER BY COALESCE(ua.completed_at, ua.started_at) DESC, ua.id DESC`,
    );
    res.json({ assessments: rows });
  } catch (err) { next(err); }
});

router.post('/delete', (req: Request, res: Response, next: NextFunction) => {
  try {
    const { ids, all } = (req.body ?? {}) as { ids?: unknown; all?: unknown };
    if (all === true) return res.json(deleteTestAssessments('all'));
    if (!Array.isArray(ids) || ids.length === 0 || !ids.every((v) => Number.isInteger(v) && v > 0)) {
      return next(createError('Give a non-empty list of assessment ids, or all: true', 400));
    }
    res.json(deleteTestAssessments(ids as number[]));
  } catch (err) { next(err); }
});

export default router;
