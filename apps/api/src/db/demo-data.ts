// Opt-in demo data for public demo deployments (DEMO_DATA env var).
//
//   DEMO_DATA=seed    add the demo organisation, logins and assessments if missing
//   DEMO_DATA=remove  delete exactly what `seed` adds
//   unset / empty     do nothing (every real install)
//
// It runs at startup, inside the API process, because sql.js holds the database
// in memory: a separate script writing the file would be overwritten.
//
// Everything is keyed on a fixed list below. Demo users are matched on username
// AND their @demo.invalid email, so `remove` never touches a real account, and an
// org entity still referenced by anything outside the demo is kept (and logged).
// `seed` only inserts what's missing and adds assessments only for users it
// creates in that run, so leaving DEMO_DATA=seed set across restarts is safe.

import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { query, execute, transaction } from './database';
import { extractResponses, AssessmentItem, DomainRef } from '../lib/survey-responses';
import { getOrgContext } from '../lib/org';

/** Password of the two public demo logins. It's published on the landing page. */
export const DEMO_PASSWORD = 'LabDemo2026';

const REGION = { code: 'TST', name: 'Test Region' };
const DISTRICT = { code: 'TST-D1', name: 'Test District' };
const FACILITIES = [
  { code: 'TST-HOSP', name: 'Test District Hospital', type: 'Hospital' },
  { code: 'TST-LAB', name: 'Test Reference Laboratory', type: 'Laboratory' },
];
// Reused by name when the install already has them; otherwise created with these codes.
const DEPARTMENTS = [
  { code: 'TST-CHEM', name: 'Clinical Chemistry' },
  { code: 'TST-MICRO', name: 'Microbiology' },
];

/** Assessment domains given to background staff (the first ones in the catalogue that have items). */
const DOMAIN_COUNT = 3;

interface DemoUser {
  user_name: string;
  first_name: string;
  last_name: string;
  // Fork role model: the demo "monitor" login is a county user (one region, summary reports).
  role: 'staff' | 'county';
  login: boolean; // false = background staff with an unusable password
  facility?: string; // facility code
  department?: string; // department code from DEPARTMENTS
}

const BACKGROUND_NAMES = [
  ['Grace', 'Mwangi'], ['Peter', 'Otieno'], ['Amina', 'Banda'], ['Joseph', 'Phiri'],
  ['Fatuma', 'Okafor'], ['David', 'Mensah'], ['Mary', 'Nkosi'], ['Samuel', 'Moyo'],
  ['Halima', 'Kamau'], ['Daniel', 'Achieng'], ['Esther', 'Tembo'], ['John', 'Juma'],
];

// 3 background staff in every facility × department cell, so no report bucket
// falls under the small-group threshold (3) that blanks it for partner users.
export const DEMO_USERS: DemoUser[] = [
  { user_name: 'staff', first_name: 'Demo', last_name: 'Staff', role: 'staff', login: true,
    facility: 'TST-HOSP', department: 'TST-CHEM' },
  { user_name: 'monitor', first_name: 'Demo', last_name: 'Partner', role: 'county', login: true },
  ...BACKGROUND_NAMES.map(([first, last], i): DemoUser => ({
    user_name: `test-staff-${String(i + 1).padStart(2, '0')}`,
    first_name: first,
    last_name: last,
    role: 'staff',
    login: false,
    facility: FACILITIES[Math.floor(i / 6)].code,
    department: DEPARTMENTS[Math.floor(i / 3) % 2].code,
  })),
];

const emailOf = (u: DemoUser) => `${u.user_name}@demo.invalid`;
const nationalIdOf = (u: DemoUser) => `DEMO-${u.user_name.toUpperCase()}`;
const ID_TYPE = 'demo';

const LEVELS = ['na', 'beginner', 'competent', 'proficient', 'expert'] as const;

// Small deterministic PRNG so every seed produces the same, varied answers.
function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const idOf = (table: string, code: string): number | null =>
  query<{ id: number }>(`SELECT id FROM ${table} WHERE code = ? COLLATE NOCASE`, [code])[0]?.id ?? null;

/** Ids of the demo users present, keyed by username (username + demo email must both match). */
function demoUserIds(): Map<string, number> {
  const out = new Map<string, number>();
  for (const u of DEMO_USERS) {
    const [row] = query<{ id: number }>('SELECT id FROM users WHERE user_name = ? AND email = ?', [u.user_name, emailOf(u)]);
    if (row) out.set(u.user_name, row.id);
  }
  return out;
}

interface DemoDomain extends DomainRef { name: string; items: AssessmentItem[] }

function pickDomains(): DemoDomain[] {
  const domains = query<DomainRef & { name: string } & Record<string, unknown>>(
    'SELECT id, code, name, version FROM assessment_domains ORDER BY id',
  );
  const out: DemoDomain[] = [];
  for (const d of domains) {
    const items = query<AssessmentItem & Record<string, unknown>>(
      `SELECT id, domain_id, competency_value, subcompetency_value, beginner, competent, proficient, expert, na
       FROM assessment_items WHERE domain_id = ? ORDER BY sort_order, id`,
      [d.id],
    );
    if (items.length) out.push({ id: d.id, code: d.code, name: d.name, version: d.version, items });
    if (out.length === DOMAIN_COUNT) break;
  }
  return out;
}

/**
 * One completed assessment, written the way survey completion writes it:
 * survey_data in the SurveyJS key format, response rows via extractResponses,
 * and the user's org placement snapshotted.
 */
function addAssessment(userId: number, domain: DemoDomain, rand: () => number, skill: number, daysAgo: number,
  review: 'approved' | 'pending'): void {
  const answers: Record<string, string> = {};
  for (const item of domain.items) {
    const r = rand();
    // Mostly around the person's own level, sometimes one off, rarely N/A.
    const level = r < 0.05 ? 0 : Math.min(4, Math.max(1, skill + (r < 0.3 ? -1 : r > 0.8 ? 1 : 0)));
    answers[`${domain.code}-${domain.version}-${item.competency_value}-${item.subcompetency_value}`] = LEVELS[level];
  }
  const surveyData = JSON.stringify(answers);
  const when = `-${daysAgo} days`;
  const { lastInsertRowid: uaId } = execute(
    `INSERT INTO user_assessments
       (user_id, domain_code, domain_name, status, survey_data, started_at, updated_at, completed_at,
        review_status, reviewed_at)
     VALUES (?, ?, ?, 'completed', ?, datetime('now', ?), datetime('now', ?), datetime('now', ?), ?,
             CASE WHEN ? = 'approved' THEN datetime('now', ?) END)`,
    [userId, domain.code, domain.name, surveyData, when, when, when, review, review, `-${daysAgo - 1} days`],
  );
  const org = getOrgContext(userId);
  for (const r of extractResponses(surveyData, domain, domain.items)) {
    execute(
      `INSERT INTO user_assessment_responses
         (user_assessment_id, user_id, domain_id, domain_code, competency_value, subcompetency_value,
          response_level, response_text, facility_id, department_id, region_id, district_id)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      [uaId, userId, r.domain_id, domain.code, r.competency_value, r.subcompetency_value, r.response_level,
       r.response_text, org?.facility_id ?? null, org?.department_id ?? null, org?.region_id ?? null,
       org?.district_id ?? null],
    );
  }
}

/** Find-or-create an org row by code; null (and a warning) if the code belongs to something else. */
function ensureOrg(table: 'regions' | 'districts' | 'facilities', code: string, name: string,
  insert: () => void): number | null {
  const [row] = query<{ id: number; name: string }>(`SELECT id, name FROM ${table} WHERE code = ? COLLATE NOCASE`, [code]);
  if (row) {
    if (row.name !== name) {
      console.warn(`[demo] ${table} code '${code}' is already used by '${row.name}': demo data not seeded`);
      return null;
    }
    return row.id;
  }
  insert();
  return idOf(table, code);
}

export interface SeedResult { usersCreated: number; assessments: number }

/** Null when a demo org code is taken by real data (nothing is seeded then). */
function seed(loginHash: string, backgroundHash: string): SeedResult | null {
  const regionId = ensureOrg('regions', REGION.code, REGION.name,
    () => execute('INSERT INTO regions (code, name) VALUES (?, ?)', [REGION.code, REGION.name]));
  if (regionId === null) return null;
  const districtId = ensureOrg('districts', DISTRICT.code, DISTRICT.name,
    () => execute('INSERT INTO districts (code, name, region_id) VALUES (?, ?, ?)', [DISTRICT.code, DISTRICT.name, regionId]));
  if (districtId === null) return null;

  const facilityIds = new Map<string, number>();
  for (const f of FACILITIES) {
    const id = ensureOrg('facilities', f.code, f.name, () => execute(
      'INSERT INTO facilities (code, name, facility_type, region_id, district_id) VALUES (?, ?, ?, ?, ?)',
      [f.code, f.name, f.type, regionId, districtId],
    ));
    if (id === null) return null;
    facilityIds.set(f.code, id);
  }

  const departmentIds = new Map<string, number>();
  for (const d of DEPARTMENTS) {
    let id: number | null = idOf('departments', d.code)
      ?? query<{ id: number }>('SELECT id FROM departments WHERE name = ? COLLATE NOCASE', [d.name])[0]?.id
      ?? null;
    if (id === null) {
      execute('INSERT INTO departments (code, name) VALUES (?, ?)', [d.code, d.name]);
      id = idOf('departments', d.code);
    }
    departmentIds.set(d.code, id!);
    for (const fid of facilityIds.values()) {
      execute('INSERT OR IGNORE INTO facility_departments (facility_id, department_id) VALUES (?, ?)', [fid, id]);
    }
  }

  const domains = pickDomains();
  if (domains.length < DOMAIN_COUNT) {
    console.warn(`[demo] only ${domains.length} assessment domain(s) with items: demo assessments limited`);
  }

  let usersCreated = 0;
  let assessments = 0;
  const existing = demoUserIds();
  DEMO_USERS.forEach((u, index) => {
    if (existing.has(u.user_name)) return;
    const clash = query<{ id: number }>(
      'SELECT id FROM users WHERE user_name = ? OR email = ? OR (national_id = ? AND id_type = ?)',
      [u.user_name, emailOf(u), nationalIdOf(u), ID_TYPE],
    );
    if (clash.length) {
      console.warn(`[demo] username '${u.user_name}' (or its demo email/ID) belongs to another account: skipped`);
      return;
    }
    const { lastInsertRowid: userId } = execute(
      `INSERT INTO users (email, first_name, last_name, national_id, id_type, user_name, password, role,
         is_first_login, is_enabled, facility_id, department_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 1, ?, ?)`,
      [emailOf(u), u.first_name, u.last_name, nationalIdOf(u), ID_TYPE, u.user_name,
       u.login ? loginHash : backgroundHash, u.role,
       u.facility ? facilityIds.get(u.facility)! : null, u.department ? departmentIds.get(u.department)! : null],
    );
    usersCreated++;

    if (u.role === 'county') {
      execute('INSERT OR IGNORE INTO user_regions (user_id, region_id) VALUES (?, ?)', [userId, regionId]);
      return;
    }
    const rand = prng(1000 + index);
    const skill = 1 + (index % 4); // spread people across beginner..expert
    if (u.login) {
      // The staff login: one approved assessment (its report has content) and one awaiting review.
      if (domains[0]) { addAssessment(userId, domains[0], rand, 2, 30, 'approved'); assessments++; }
      if (domains[1]) { addAssessment(userId, domains[1], rand, 2, 3, 'pending'); assessments++; }
      return;
    }
    domains.forEach((d, di) => {
      addAssessment(userId, d, rand, skill, 20 + index * 7 + di * 3, 'approved');
      assessments++;
    });
  });
  return { usersCreated, assessments };
}

export interface RemoveResult { usersRemoved: number; kept: string[] }

function remove(): RemoveResult {
  const ids = [...demoUserIds().values()];
  const kept: string[] = [];
  if (ids.length) {
    const inList = `(${ids.map(() => '?').join(',')})`;
    execute(`DELETE FROM user_assessment_responses WHERE user_id IN ${inList}`, ids);
    execute(`DELETE FROM user_assessments WHERE user_id IN ${inList}`, ids);
    execute(`DELETE FROM user_regions WHERE user_id IN ${inList}`, ids);
    execute(`DELETE FROM users WHERE id IN ${inList}`, ids);
    // Sessions keep the user id inside their JSON data.
    const idSet = new Set(ids);
    for (const s of query<{ sid: string; data: string }>('SELECT sid, data FROM sessions')) {
      let uid: unknown;
      try { uid = (JSON.parse(s.data) as { userId?: unknown }).userId; } catch { continue; }
      if (typeof uid === 'number' && idSet.has(uid)) execute('DELETE FROM sessions WHERE sid = ?', [s.sid]);
    }
  }

  // Sum of COUNT(*) subqueries, each taking the same id.
  const inUse = (counts: string[], id: number) =>
    query<{ n: number }>(`SELECT ${counts.map((c) => `(${c})`).join(' + ')} AS n`, counts.map(() => id))[0].n > 0;

  for (const f of FACILITIES) {
    const id = idOf('facilities', f.code);
    if (id === null) continue;
    if (inUse(['SELECT COUNT(*) FROM users WHERE facility_id = ?',
               'SELECT COUNT(*) FROM user_assessment_responses WHERE facility_id = ?'], id)) {
      kept.push(`facility ${f.code}`);
      continue;
    }
    execute('DELETE FROM facility_departments WHERE facility_id = ?', [id]);
    execute('DELETE FROM facilities WHERE id = ?', [id]);
  }

  const districtId = idOf('districts', DISTRICT.code);
  if (districtId !== null) {
    if (inUse(['SELECT COUNT(*) FROM facilities WHERE district_id = ?',
               'SELECT COUNT(*) FROM user_assessment_responses WHERE district_id = ?'], districtId)) {
      kept.push(`district ${DISTRICT.code}`);
    } else {
      execute('DELETE FROM districts WHERE id = ?', [districtId]);
    }
  }

  const regionId = idOf('regions', REGION.code);
  if (regionId !== null) {
    if (inUse(['SELECT COUNT(*) FROM districts WHERE region_id = ?',
               'SELECT COUNT(*) FROM facilities WHERE region_id = ?',
               'SELECT COUNT(*) FROM user_regions WHERE region_id = ?',
               'SELECT COUNT(*) FROM user_assessment_responses WHERE region_id = ?'], regionId)) {
      kept.push(`region ${REGION.code}`);
    } else {
      execute('DELETE FROM regions WHERE id = ?', [regionId]);
    }
  }

  // Only departments the demo created (by code); shared ones were just unlinked above.
  for (const d of DEPARTMENTS) {
    const id = idOf('departments', d.code);
    if (id === null) continue;
    if (inUse(['SELECT COUNT(*) FROM users WHERE department_id = ?',
               'SELECT COUNT(*) FROM facility_departments WHERE department_id = ?',
               'SELECT COUNT(*) FROM user_assessment_responses WHERE department_id = ?'], id)) {
      kept.push(`department ${d.code}`);
      continue;
    }
    execute('DELETE FROM departments WHERE id = ?', [id]);
  }

  return { usersRemoved: ids.length, kept };
}

/**
 * Apply the DEMO_DATA mode. Never throws: a problem with demo data is logged
 * and the server starts anyway.
 */
export async function applyDemoData(rawMode: string | undefined): Promise<void> {
  const mode = (rawMode ?? '').trim().toLowerCase();
  if (!mode) return;
  try {
    if (mode === 'seed') {
      // bcrypt is async and transaction() is not, so hash first.
      const loginHash = await bcrypt.hash(DEMO_PASSWORD, 12);
      const backgroundHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 12);
      const r = transaction(() => seed(loginHash, backgroundHash));
      if (r) {
        console.log(r.usersCreated
          ? `[demo] seeded ${r.usersCreated} user(s), ${r.assessments} assessment(s)`
          : '[demo] demo data already present');
      }
    } else if (mode === 'remove') {
      const r = transaction(() => remove());
      console.log(`[demo] removed ${r.usersRemoved} demo user(s)`);
      if (r.kept.length) {
        console.warn(`[demo] kept ${r.kept.join(', ')}: still used by data outside the demo`);
      }
    } else {
      console.warn(`[demo] DEMO_DATA='${rawMode}' not recognised (use 'seed' or 'remove'): ignored`);
    }
  } catch (err) {
    console.error('[demo] demo data failed, server starting without it:', err);
  }
}
