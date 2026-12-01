// Test org units (plans/archive/2026-12-01-test-org-units.md).
//
// A county with regions.is_test = 1 is a sandbox: its sub-counties and
// facilities are test too (no flag of their own). Test data is left out of the
// national report, test assessments can be hard-deleted, and the one-click
// survey fill works only there. The flag is set once by migration 13 and is
// never writable through the API; the admin API refuses to move a sub-county
// or facility between a test county and a real one, so real and test data
// never mix.

import { Database } from 'sql.js';
import { query, execute, transaction } from '../db/database';
import { REGION, DISTRICT } from './org-labels';

const firstFree = (db: Database, table: string, base: string): string => {
  for (let n = 1; ; n++) {
    const code = n === 1 ? base : `${base}-${n}`;
    const taken = db.exec(`SELECT 1 FROM ${table} WHERE code = ? COLLATE NOCASE`, [code]);
    if (taken.length === 0 || taken[0].values.length === 0) return code;
  }
};

const idByCode = (db: Database, table: string, code: string): number =>
  Number(db.exec(`SELECT id FROM ${table} WHERE code = ? COLLATE NOCASE`, [code])[0].values[0][0]);

/** Migration 13: one test county → sub-county → facility, linked to every department. */
export function seedTestOrg(db: Database): void {
  const regionCode = firstFree(db, 'regions', 'TEST');
  db.run('INSERT INTO regions (code, name, is_test) VALUES (?, ?, 1)', [regionCode, `Test ${REGION.one}`]);
  const regionId = idByCode(db, 'regions', regionCode);

  const districtCode = firstFree(db, 'districts', 'TEST-SC');
  db.run('INSERT INTO districts (code, name, region_id) VALUES (?, ?, ?)', [districtCode, `Test ${DISTRICT.one}`, regionId]);
  const districtId = idByCode(db, 'districts', districtCode);

  const facilityCode = firstFree(db, 'facilities', 'TEST-FAC');
  db.run('INSERT INTO facilities (code, name, region_id, district_id) VALUES (?, ?, ?, ?)',
    [facilityCode, 'Test Facility', regionId, districtId]);
  const facilityId = idByCode(db, 'facilities', facilityCode);

  db.run(
    `INSERT INTO facility_departments (facility_id, department_id)
     SELECT ?, id FROM departments WHERE archived_at IS NULL`,
    [facilityId],
  );
  console.log(`[db] test org units seeded (${regionCode} / ${districtCode} / ${facilityCode})`);
}

// ── Lookups ───────────────────────────────────────────────────────────────────
// SQL fragments are exported so report and workbook queries can filter in SQL.

export const TEST_REGION_IDS_SQL = 'SELECT id FROM regions WHERE is_test = 1';
export const TEST_DISTRICT_IDS_SQL = `SELECT id FROM districts WHERE region_id IN (${TEST_REGION_IDS_SQL})`;
export const TEST_FACILITY_IDS_SQL = `SELECT id FROM facilities WHERE region_id IN (${TEST_REGION_IDS_SQL})`;

/** Users placed in a test unit: a test facility, or a test county/sub-county assignment. */
export const TEST_USER_IDS_SQL = `
  SELECT id FROM users WHERE facility_id IN (${TEST_FACILITY_IDS_SQL})
  UNION SELECT user_id FROM user_regions WHERE region_id IN (${TEST_REGION_IDS_SQL})
  UNION SELECT user_id FROM user_districts WHERE district_id IN (${TEST_DISTRICT_IDS_SQL})`;

const exists = (sql: string, params: (number | null)[]): boolean => query(sql, params).length > 0;

export const isTestRegion = (regionId: number | null | undefined): boolean =>
  regionId != null && exists('SELECT 1 FROM regions WHERE id = ? AND is_test = 1', [regionId]);

export const isTestDistrict = (districtId: number | null | undefined): boolean =>
  districtId != null && exists(`SELECT 1 FROM districts WHERE id = ? AND region_id IN (${TEST_REGION_IDS_SQL})`, [districtId]);

export const isTestFacility = (facilityId: number | null | undefined): boolean =>
  facilityId != null && exists(`SELECT 1 FROM facilities WHERE id = ? AND region_id IN (${TEST_REGION_IDS_SQL})`, [facilityId]);

/** The user's current facility is a test facility (gates the one-click fill). */
export const userInTestFacility = (userId: number): boolean =>
  exists(`SELECT 1 FROM users WHERE id = ? AND facility_id IN (${TEST_FACILITY_IDS_SQL})`, [userId]);

/**
 * SQL expression (1/0) over a `user_assessments` alias: a test assessment may be
 * hard-deleted. It is one when it has response rows and every one was
 * snapshotted in a test county, or (not submitted, or no rows written) when its
 * owner currently sits in a test facility.
 */
export const testAssessmentSql = (ua: string): string => `
  CASE WHEN EXISTS (SELECT 1 FROM user_assessment_responses r WHERE r.user_assessment_id = ${ua}.id)
    THEN NOT EXISTS (SELECT 1 FROM user_assessment_responses r WHERE r.user_assessment_id = ${ua}.id
                       AND NOT COALESCE(r.region_id IN (${TEST_REGION_IDS_SQL}), 0))
    ELSE ${ua}.user_id IN (SELECT id FROM users WHERE facility_id IN (${TEST_FACILITY_IDS_SQL}))
  END`;

export const isTestAssessment = (userAssessmentId: number): boolean =>
  exists(`SELECT 1 FROM user_assessments ua WHERE ua.id = ? AND ${testAssessmentSql('ua')}`, [userAssessmentId]);

/**
 * Hard-delete the test assessments among `ids` (or every test assessment when
 * `ids` is 'all') in one transaction. Ids that aren't test assessments are
 * skipped, never deleted. Returns how many were deleted and skipped.
 */
export function deleteTestAssessments(ids: number[] | 'all'): { deleted: number; skipped: number } {
  return transaction(() => {
    const targets = ids === 'all'
      ? query<{ id: number }>(`SELECT ua.id FROM user_assessments ua WHERE ${testAssessmentSql('ua')}`).map((r) => r.id)
      : [...new Set(ids)].filter(isTestAssessment);
    for (const id of targets) {
      execute('DELETE FROM user_assessment_responses WHERE user_assessment_id = ?', [id]);
      execute('DELETE FROM user_assessments WHERE id = ?', [id]);
    }
    return { deleted: targets.length, skipped: ids === 'all' ? 0 : new Set(ids).size - targets.length };
  });
}

/** Hard-delete an assessment and its response rows. Callers check isTestAssessment first. */
export function deleteAssessment(userAssessmentId: number): void {
  transaction(() => {
    execute('DELETE FROM user_assessment_responses WHERE user_assessment_id = ?', [userAssessmentId]);
    execute('DELETE FROM user_assessments WHERE id = ?', [userAssessmentId]);
  });
}
