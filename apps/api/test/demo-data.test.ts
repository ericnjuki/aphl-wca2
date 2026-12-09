import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { execute, query } from '../src/db/database';
import { applyDemoData, DEMO_PASSWORD, DEMO_USERS } from '../src/db/demo-data';
import { initTestDb, resetDb, testApp, asUser, createUser, createFacility, createDepartment } from './helpers';

const app = testApp();
const get = (path: string, userId: number) => request(app).get(path).set(asUser(userId));

const one = <T extends Record<string, unknown>>(sql: string, params: (string | number)[] = []) =>
  query<T>(sql, params)[0];
const count = (sql: string, params: (string | number)[] = []) => one<{ n: number }>(sql, params).n;
const userId = (name: string) => one<{ id: number }>('SELECT id FROM users WHERE user_name = ?', [name])?.id;
const idByCode = (table: string, code: string) =>
  one<{ id: number }>(`SELECT id FROM ${table} WHERE code = ? COLLATE NOCASE`, [code])?.id;

/** Row counts of everything the demo touches, to compare before/after. */
const snapshot = () => ({
  users: count('SELECT COUNT(*) AS n FROM users'),
  assessments: count('SELECT COUNT(*) AS n FROM user_assessments'),
  responses: count('SELECT COUNT(*) AS n FROM user_assessment_responses'),
  regions: count('SELECT COUNT(*) AS n FROM regions'),
  districts: count('SELECT COUNT(*) AS n FROM districts'),
  facilities: count('SELECT COUNT(*) AS n FROM facilities'),
  departments: count('SELECT COUNT(*) AS n FROM departments'),
  links: count('SELECT COUNT(*) AS n FROM facility_departments'),
  userRegions: count('SELECT COUNT(*) AS n FROM user_regions'),
});

/** Every `suppressed` / `privacy_hidden` flag anywhere in a report payload. */
function hiddenFlags(body: unknown, path = ''): string[] {
  if (!body || typeof body !== 'object') return [];
  return Object.entries(body as Record<string, unknown>).flatMap(([k, v]) =>
    (k === 'suppressed' || k === 'privacy_hidden') && v ? [`${path}.${k}=${String(v)}`] : hiddenFlags(v, `${path}.${k}`));
}

// A small catalogue: three domains with items plus one empty domain the demo must skip.
function seedCatalogue(): void {
  execute('DELETE FROM assessment_items');
  execute('DELETE FROM assessment_domains');
  execute('DELETE FROM sessions');
  execute("INSERT INTO assessment_domains (code, name, version) VALUES ('EMPTY', 'No items yet', 1)");
  for (const code of ['QMS', 'BIO', 'LIS']) {
    execute('INSERT INTO assessment_domains (code, name, version) VALUES (?, ?, 1)', [code, `Domain ${code}`]);
    const domainId = idByCode('assessment_domains', code);
    for (const sub of ['1.01', '1.02', '2.01']) {
      execute(
        `INSERT INTO assessment_items (domain_id, competency_value, competency_text, subcompetency_value,
           subcompetency_text, beginner, competent, proficient, expert, na)
         VALUES (?, ?, 'Competency', ?, 'Sub', 'b', 'c', 'p', 'e', 'n')`,
        [domainId, sub.split('.')[0], sub],
      );
    }
  }
}

// Seeding hashes passwords with bcrypt at the production cost (~1s each here).
describe('DEMO_DATA', { timeout: 30_000 }, () => {
  beforeAll(initTestDb);
  beforeEach(() => {
    resetDb();
    seedCatalogue();
  });

  it('does nothing when unset or unrecognised', async () => {
    const before = snapshot();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await applyDemoData(undefined);
    await applyDemoData('');
    await applyDemoData('yes');
    expect(snapshot()).toEqual(before);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("'yes' not recognised"));
    warn.mockRestore();
  });

  it('seeds two password-ready demo logins and background staff', async () => {
    await applyDemoData(' Seed ');

    const staff = one<{ id: number; password: string; role: string; is_first_login: number; facility_id: number }>(
      "SELECT id, password, role, is_first_login, facility_id FROM users WHERE user_name = 'staff'");
    const monitor = one<{ id: number; password: string; role: string; is_first_login: number }>(
      "SELECT id, password, role, is_first_login FROM users WHERE user_name = 'monitor'");
    expect(staff.role).toBe('staff');
    expect(monitor.role).toBe('monitor');
    expect(staff.is_first_login).toBe(0);
    expect(monitor.is_first_login).toBe(0);
    expect(await bcrypt.compare(DEMO_PASSWORD, staff.password)).toBe(true);
    expect(await bcrypt.compare(DEMO_PASSWORD, monitor.password)).toBe(true);

    // Background staff can't log in with the demo password.
    const bg = one<{ password: string }>("SELECT password FROM users WHERE user_name = 'test-staff-01'");
    expect(await bcrypt.compare(DEMO_PASSWORD, bg.password)).toBe(false);
    expect(count("SELECT COUNT(*) AS n FROM users WHERE user_name LIKE 'test-staff-%'")).toBe(12);

    // The monitor is assigned to Test Region, which holds the whole demo org.
    const region = idByCode('regions', 'TST');
    expect(query('SELECT region_id FROM user_regions WHERE user_id = ?', [monitor.id])).toEqual([{ region_id: region }]);
    expect(count('SELECT COUNT(*) AS n FROM facilities WHERE region_id = ? AND district_id = ?',
      [region, idByCode('districts', 'TST-D1')])).toBe(2);

    // staff: one approved and one pending, both completed (no resumable in-progress survey).
    expect(query(`SELECT status, review_status FROM user_assessments WHERE user_id = ? ORDER BY review_status`, [staff.id]))
      .toEqual([{ status: 'completed', review_status: 'approved' }, { status: 'completed', review_status: 'pending' }]);

    // Responses are snapshotted with the full org placement, and only the three domains with items are used.
    expect(count(`SELECT COUNT(*) AS n FROM user_assessment_responses
                  WHERE region_id IS NULL OR district_id IS NULL OR facility_id IS NULL OR department_id IS NULL`)).toBe(0);
    expect(query('SELECT DISTINCT domain_code FROM user_assessments ORDER BY domain_code').map((r) => r.domain_code))
      .toEqual(['BIO', 'LIS', 'QMS']);
    expect(count('SELECT COUNT(*) AS n FROM user_assessments WHERE survey_data IS NULL')).toBe(0);

    // The staff login's own report has content.
    const mine = await get('/my-assessments', staff.id);
    expect(mine.status).toBe(200);
  });

  it('gives the monitor reports where no row is hidden as a small group', async () => {
    await applyDemoData('seed');
    const monitor = userId('monitor');
    const region = idByCode('regions', 'TST');

    const paths = [
      `/reports/regions/${region}`,
      `/reports/districts/${idByCode('districts', 'TST-D1')}`,
      `/reports/facilities/${idByCode('facilities', 'TST-HOSP')}`,
      `/reports/facilities/${idByCode('facilities', 'TST-LAB')}`,
    ];
    for (const domain of ['', 'QMS', 'BIO', 'LIS']) {
      for (const p of paths) {
        const res = await get(domain ? `${p}?domain_code=${domain}` : p, monitor);
        expect(res.status, p).toBe(200);
        expect(hiddenFlags(res.body), `${p} ${domain}`).toEqual([]);
        expect(res.body.meta.total_respondents, `${p} ${domain}`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('is idempotent and leaves what visitors did alone', async () => {
    await applyDemoData('seed');
    const staff = userId('staff');
    execute("INSERT INTO user_assessments (user_id, domain_code, domain_name) VALUES (?, 'LIS', 'Domain LIS')", [staff]);
    const before = snapshot();

    await applyDemoData('seed');
    expect(snapshot()).toEqual(before);
    expect(count("SELECT COUNT(*) AS n FROM user_assessments WHERE user_id = ? AND status = 'in_progress'", [staff])).toBe(1);
  });

  it('remove deletes exactly the demo data and nothing else', async () => {
    const admin = createUser({ role: 'admin' });
    // An install that already has a Microbiology department: the demo reuses it and must not delete it.
    const micro = createDepartment('MICRO', 'Microbiology');
    const realFacility = createFacility('REAL', 'Real Hospital');
    execute('INSERT INTO facility_departments (facility_id, department_id) VALUES (?, ?)', [realFacility, micro]);
    const before = snapshot();

    await applyDemoData('seed');
    expect(count('SELECT COUNT(*) AS n FROM departments')).toBe(before.departments + 1); // only Clinical Chemistry is new
    const staff = userId('staff');
    execute("INSERT INTO sessions (sid, data, expires_at) VALUES ('demo', ?, ?)",
      [JSON.stringify({ userId: staff }), Date.now() + 60_000]);
    execute("INSERT INTO sessions (sid, data, expires_at) VALUES ('admin', ?, ?)",
      [JSON.stringify({ userId: admin }), Date.now() + 60_000]);
    execute("INSERT INTO user_assessments (user_id, domain_code, domain_name) VALUES (?, 'LIS', 'Domain LIS')", [staff]);

    await applyDemoData('remove');
    expect(snapshot()).toEqual(before);
    expect(query('SELECT sid FROM sessions')).toEqual([{ sid: 'admin' }]);
    expect(idByCode('departments', 'MICRO')).toBe(micro);
    expect(count('SELECT COUNT(*) AS n FROM facility_departments WHERE department_id = ?', [micro])).toBe(1);

    // Seeding again after a remove brings the demo back.
    await applyDemoData('seed');
    expect(count("SELECT COUNT(*) AS n FROM users WHERE email LIKE '%@demo.invalid'")).toBe(DEMO_USERS.length);
  });

  it('remove keeps a demo facility that a real user was placed in, and says so', async () => {
    await applyDemoData('seed');
    const hosp = idByCode('facilities', 'TST-HOSP');
    const real = createUser({ facilityId: hosp });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    await applyDemoData('remove');
    expect(count("SELECT COUNT(*) AS n FROM users WHERE email LIKE '%@demo.invalid'")).toBe(0);
    expect(count('SELECT COUNT(*) AS n FROM users WHERE id = ?', [real])).toBe(1);
    expect(idByCode('facilities', 'TST-HOSP')).toBe(hosp);
    expect(idByCode('facilities', 'TST-LAB')).toBeUndefined();
    expect(idByCode('districts', 'TST-D1')).toBeDefined(); // still holds TST-HOSP
    expect(idByCode('regions', 'TST')).toBeDefined();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('facility TST-HOSP'));
    warn.mockRestore();
  });

  it('never takes over or deletes a real account that already uses a demo username', async () => {
    const realStaff = createUser({ email: 'real.person@example.org' });
    execute("UPDATE users SET user_name = 'staff' WHERE id = ?", [realStaff]);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    await applyDemoData('seed');
    expect(one<{ email: string }>("SELECT email FROM users WHERE user_name = 'staff'").email).toBe('real.person@example.org');
    expect(count('SELECT COUNT(*) AS n FROM user_assessments WHERE user_id = ?', [realStaff])).toBe(0);
    expect(userId('monitor')).toBeDefined();

    await applyDemoData('remove');
    expect(userId('staff')).toBe(realStaff);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("'staff'"));
    warn.mockRestore();
  });

  it('seeds nothing when the Test Region code belongs to a real region', async () => {
    execute("INSERT INTO regions (code, name) VALUES ('TST', 'Tester County')");
    const before = snapshot();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    await applyDemoData('seed');
    expect(snapshot()).toEqual(before);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("'Tester County'"));
    warn.mockRestore();
  });
});
