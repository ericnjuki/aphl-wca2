// Synthetic data for the landing page screenshots (apps/web/scripts/landing-shots.mjs).
//
// Run it on a COPY of a database, never a real one: it deletes every user except
// admins, every assessment and the whole organisation (regions, districts,
// facilities, departments), then fills in 8 regions of made-up labs and staff with
// completed assessments, some approved and some waiting for review.
//
//   DB_PATH=<copy>/landing-shots.db npx ts-node --transpile-only scripts/landing-shots-data.ts
//
// It refuses to run unless the DB_PATH file name contains "landing-shots".

import path from 'path';
import bcrypt from 'bcryptjs';
import env from '../src/config/env';
import { getDb, persistDb, query, execute, transaction } from '../src/db/database';
import { runMigrations } from '../src/db/migrations';
import { extractResponses, AssessmentItem, DomainRef } from '../src/lib/survey-responses';
import { getOrgContext } from '../src/lib/org';

/** Login for the survey screenshot (a staff account with no assessments yet). */
const SHOTS_STAFF = { username: 'staff', password: 'LabDemo2026' };

const REGIONS = ['Kakamega', 'Kiambu', 'Kisumu', 'Machakos', 'Mombasa', 'Nairobi', 'Nakuru', 'Uasin Gishu'];
const DEPARTMENTS = ['Microbiology', 'Clinical Chemistry', 'Haematology', 'Quality Assurance'];
/** Each department's own domain; everyone also takes the common ones. */
const DEPT_DOMAIN: Record<string, string> = { Microbiology: 'MCB', 'Clinical Chemistry': 'CHM' };
const COMMON_DOMAINS = ['GEN', 'QMS'];

const FIRST = ['Joyce', 'Collins', 'Esther', 'Cynthia', 'Peter', 'Winnie', 'Lilian', 'Joseph', 'Daniel', 'Hassan',
  'Amina', 'Quinter', 'Grace', 'Brian', 'Mercy', 'Kevin', 'Faith', 'Dennis', 'Agnes', 'Samuel'];
const LAST = ['Wafula', 'Achieng', 'Simiyu', 'Kamau', 'Njeri', 'Waweru', 'Ochieng', 'Akinyi', 'Njoroge', 'Mohamed',
  'Nyambura', 'Otieno', 'Mutua', 'Chebet', 'Kiprop', 'Wanjiru', 'Omondi', 'Muthoni', 'Kariuki', 'Barasa'];

const LEVELS = ['na', 'beginner', 'competent', 'proficient', 'expert'] as const;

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

interface Domain extends DomainRef { name: string; items: AssessmentItem[] }

function loadDomain(code: string): Domain {
  const [d] = query<DomainRef & { name: string } & Record<string, unknown>>(
    'SELECT id, code, name, version FROM assessment_domains WHERE code = ?', [code]);
  if (!d) throw new Error(`domain ${code} not found`);
  const items = query<AssessmentItem & Record<string, unknown>>(
    `SELECT id, domain_id, competency_value, subcompetency_value, beginner, competent, proficient, expert, na
     FROM assessment_items WHERE domain_id = ? ORDER BY sort_order, id`, [d.id]);
  return { id: d.id, code: d.code, name: d.name, version: d.version, items };
}

/** A completed assessment, written the way survey completion writes it (as src/db/demo-data.ts does). */
function addAssessment(userId: number, domain: Domain, rand: () => number, skill: number, minutesAgo: number,
  review: 'approved' | 'pending'): void {
  const answers: Record<string, string> = {};
  for (const item of domain.items) {
    const level = rand() < 0.05 ? 0 : Math.min(4, Math.max(1, Math.round(skill + (rand() - 0.5) * 2.2)));
    answers[`${domain.code}-${domain.version}-${item.competency_value}-${item.subcompetency_value}`] = LEVELS[level];
  }
  const surveyData = JSON.stringify(answers);
  const when = `-${minutesAgo} minutes`;
  const { lastInsertRowid: uaId } = execute(
    `INSERT INTO user_assessments
       (user_id, domain_code, domain_name, status, survey_data, started_at, updated_at, completed_at,
        review_status, reviewed_at)
     VALUES (?, ?, ?, 'completed', ?, datetime('now', ?), datetime('now', ?), datetime('now', ?), ?,
             CASE WHEN ? = 'approved' THEN datetime('now', ?) END)`,
    [userId, domain.code, domain.name, surveyData, when, when, when, review, review, when],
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

async function main(): Promise<void> {
  if (!path.basename(env.dbPath).includes('landing-shots')) {
    throw new Error(`refusing to run on ${env.dbPath}: use a copy whose file name contains "landing-shots"`);
  }
  await runMigrations(await getDb());
  const staffHash = await bcrypt.hash(SHOTS_STAFF.password, 10);
  const domains = Object.fromEntries(
    [...COMMON_DOMAINS, ...Object.values(DEPT_DOMAIN)].map((c) => [c, loadDomain(c)]));

  transaction(() => {
    // Wipe everything but the admins and the assessment catalogue.
    execute('DELETE FROM user_assessment_responses');
    execute('DELETE FROM user_assessments');
    execute('DELETE FROM user_regions');
    execute('DELETE FROM sessions');
    execute("DELETE FROM users WHERE role <> 'admin'");
    execute('UPDATE users SET facility_id = NULL, department_id = NULL');
    execute('DELETE FROM facility_departments');
    execute('DELETE FROM facilities');
    execute('DELETE FROM districts');
    execute('DELETE FROM regions');
    execute('DELETE FROM departments');

    const deptIds = DEPARTMENTS.map((name, i) => {
      execute('INSERT INTO departments (code, name) VALUES (?, ?)', [`D${i + 1}`, name]);
      return query<{ id: number }>('SELECT id FROM departments WHERE code = ?', [`D${i + 1}`])[0].id;
    });

    const rand = prng(42);
    let person = 0;
    let letter = 0;
    let loginMade = false;
    REGIONS.forEach((region, ri) => {
      const { lastInsertRowid: regionId } = execute('INSERT INTO regions (code, name) VALUES (?, ?)',
        [`R${ri + 1}`, region]);
      // Each region leans a little stronger or weaker, so the chart has some shape.
      const regionSkill = 1.9 + ((ri * 37) % 10) / 10;
      for (let di = 0; di < 2; di++) {
        const { lastInsertRowid: districtId } = execute(
          'INSERT INTO districts (code, name, region_id) VALUES (?, ?, ?)',
          [`R${ri + 1}-D${di + 1}`, `${region} ${di === 0 ? 'Central' : 'East'}`, regionId]);
        const tag = String.fromCharCode(65 + (letter++ % 26));
        const name = di === 0 ? `County Referral Laboratory ${tag}` : `Sub-county Hospital Laboratory ${tag}`;
        const { lastInsertRowid: facilityId } = execute(
          'INSERT INTO facilities (code, name, facility_type, region_id, district_id) VALUES (?, ?, ?, ?, ?)',
          [`R${ri + 1}-F${di + 1}`, name, 'Laboratory', regionId, districtId]);
        for (const id of deptIds) {
          execute('INSERT INTO facility_departments (facility_id, department_id) VALUES (?, ?)', [facilityId, id]);
        }
        // 5 staff per facility, spread over the departments.
        for (let s = 0; s < 5; s++) {
          const dept = DEPARTMENTS[(s + di) % DEPARTMENTS.length];
          const first = FIRST[(person * 7) % FIRST.length];
          const last = LAST[(person * 3 + ri) % LAST.length];
          const isLogin = !loginMade && dept === 'Microbiology';
          const userName = isLogin ? SHOTS_STAFF.username : `${first}.${last}.${person}`.toLowerCase();
          const { lastInsertRowid: userId } = execute(
            `INSERT INTO users (email, first_name, last_name, national_id, id_type, user_name, password, role,
               is_first_login, is_enabled, facility_id, department_id)
             VALUES (?, ?, ?, ?, 'national_id', ?, ?, 'staff', 0, 1, ?, ?)`,
            [`${first[0].toLowerCase()}${last.toLowerCase()}${person}@example.org`, first, last, `SHOT-${person}`,
             userName, staffHash, facilityId, deptIds[DEPARTMENTS.indexOf(dept)]]);
          person++;
          if (isLogin) { loginMade = true; continue; } // the survey shot starts from an empty form
          const skill = Math.min(3.6, Math.max(1.2, regionSkill + (rand() - 0.5) * 1.4));
          const mine = [DEPT_DOMAIN[dept], ...COMMON_DOMAINS].filter(Boolean) as string[];
          mine.forEach((code, k) => {
            addAssessment(Number(userId), domains[code], rand, skill, 60 * 24 * 2 + person * 397 + k * 211,
              rand() < 0.3 ? 'pending' : 'approved');
          });
        }
      }
    });
  });
  persistDb();
  const n = (sql: string) => query<{ n: number }>(sql)[0].n;
  console.log(`[landing-shots] ${n("SELECT COUNT(*) AS n FROM users WHERE role = 'staff'")} staff, `
    + `${n('SELECT COUNT(*) AS n FROM user_assessments')} assessments `
    + `(${n("SELECT COUNT(*) AS n FROM user_assessments WHERE review_status = 'pending'")} pending) in ${env.dbPath}`);
}

main().catch((err) => { console.error(err); process.exit(1); });
