import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { query, execute } from '../src/db/database';
import { XLSX_MIME, loadWorkbook } from '../src/lib/workbook/xlsx';
import {
  initTestDb, resetDb, testApp, asUser, createUser, createRegion, createDistrict, createFacility, createDepartment,
  createCounty, addResponse, buildWorkbook, binaryParser, USERS_HEADER, userSheetRow,
} from './helpers';
import type * as ExcelJS from 'exceljs';

// Test org units (plans/archive/2026-12-01-test-org-units.md → Tests).

const app = testApp();

const lastAssessment = (userId: number) =>
  query<{ id: number }>('SELECT id FROM user_assessments WHERE user_id = ? ORDER BY id DESC LIMIT 1', [userId])[0].id;
const assessmentExists = (id: number) => query('SELECT id FROM user_assessments WHERE id = ?', [id]).length > 0;
const responsesOf = (id: number) =>
  query<{ region_id: number }>('SELECT region_id FROM user_assessment_responses WHERE user_assessment_id = ?', [id]);

let real: number, realDist: number, realFac: number;
let test: number, testDist: number, testFac: number;
let admin: number;

function seedOrg(): void {
  resetDb();
  real = createRegion('DSM', 'Dar es Salaam');
  realDist = createDistrict('TMK', 'Temeke', real);
  realFac = createFacility('F1', 'Temeke Hospital', { regionId: real, districtId: realDist });
  test = createRegion('TEST', 'Test County', { isTest: true });
  testDist = createDistrict('TEST-SC', 'Test Sub-county', test);
  testFac = createFacility('TEST-FAC', 'Test Facility', { regionId: test, districtId: testDist });
  admin = createUser({ role: 'admin', email: 'boss@example.test' });
}

/** n staff in a facility, each with one approved response snapshotted there. */
function respondents(n: number, facilityId: number, regionId: number, districtId: number, level = 2): number[] {
  return Array.from({ length: n }, () => {
    const u = createUser({ facilityId });
    addResponse({ userId: u, facilityId, regionId, districtId, level });
    return u;
  });
}

describe('test org units', () => {
  beforeAll(initTestDb);
  beforeEach(seedOrg);

  describe('national report', () => {
    beforeEach(() => {
      respondents(3, realFac, real, realDist, 2);
      respondents(3, testFac, test, testDist, 4);
    });

    it('leaves the test county out of every figure, for every role', async () => {
      for (const role of ['admin', 'national'] as const) {
        const uid = role === 'admin' ? admin : createUser({ role });
        const res = await request(app).get('/reports/national').set(asUser(uid));
        expect(res.status, role).toBe(200);
        expect(res.body.meta, role).toMatchObject({ total_respondents: 3, unassigned_respondents: 0, avg_level: 2 });
        const realRows = res.body.items.filter((i: { test?: boolean }) => !i.test);
        expect(realRows.map((i: { region_id: number }) => i.region_id), role).toEqual([real]);
      }
    });

    it('gives admins (only) the test county back as a flagged extra row', async () => {
      const adm = await request(app).get('/reports/national').set(asUser(admin));
      expect(adm.body.items.find((i: { region_id: number }) => i.region_id === test))
        .toMatchObject({ test: true, respondents: 3, avg_level: 4 });

      const nat = await request(app).get('/reports/national').set(asUser(createUser({ role: 'national' })));
      expect(nat.body.items.some((i: { region_id: number }) => i.region_id === test)).toBe(false);
    });

    it('the test county report works for its coordinator; real reports carry is_test false', async () => {
      const coord = createCounty(test);
      const own = await request(app).get(`/reports/regions/${test}`).set(asUser(coord));
      expect(own.status).toBe(200);
      expect(own.body.meta.total_respondents).toBe(3);
      expect(own.body.region.is_test).toBe(true);
      expect((await request(app).get(`/reports/regions/${real}`).set(asUser(coord))).status).toBe(403);

      const realRes = await request(app).get(`/reports/regions/${real}`).set(asUser(admin));
      expect(realRes.body.meta.total_respondents).toBe(3);
      expect(realRes.body.region.is_test).toBe(false);

      const dist = await request(app).get(`/reports/districts/${testDist}`).set(asUser(admin));
      expect(dist.body.district.is_test).toBe(true);
      const fac = await request(app).get(`/reports/facilities/${testFac}`).set(asUser(admin));
      expect(fac.body.facility.is_test).toBe(true);
    });
  });

  describe('deleting test assessments', () => {
    let testStaff: number, realStaff: number, other: number;
    let testA: number, realA: number;

    beforeEach(() => {
      [testStaff, other] = respondents(2, testFac, test, testDist);
      testA = lastAssessment(testStaff);
      [realStaff] = respondents(1, realFac, real, realDist);
      realA = lastAssessment(realStaff);
    });

    it('flags test assessments in My Assessments', async () => {
      const t = await request(app).get('/my-assessments').set(asUser(testStaff));
      expect(t.body.assessments[0].is_test).toBe(true);
      const r = await request(app).get(`/my-assessments/${realA}`).set(asUser(realStaff));
      expect(r.body.assessment.is_test).toBe(false);
    });

    it('owner can delete a test assessment, with its responses', async () => {
      const res = await request(app).delete(`/my-assessments/${testA}`).set(asUser(testStaff));
      expect(res.status).toBe(200);
      expect(assessmentExists(testA)).toBe(false);
      expect(responsesOf(testA)).toHaveLength(0);
    });

    it('a real assessment is not found, even for its owner', async () => {
      expect((await request(app).delete(`/my-assessments/${realA}`).set(asUser(realStaff))).status).toBe(404);
      expect(assessmentExists(realA)).toBe(true);
    });

    it("another user's test assessment is not found", async () => {
      expect((await request(app).delete(`/my-assessments/${testA}`).set(asUser(other))).status).toBe(404);
      expect(assessmentExists(testA)).toBe(true);
    });

    it('an unsubmitted assessment is test when its owner sits in a test facility', async () => {
      const started = await request(app).post('/survey/sessions').set(asUser(testStaff))
        .send({ domain_code: 'LAB', domain_name: 'Lab' });
      const id = started.body.session.id;
      expect((await request(app).delete(`/my-assessments/${id}`).set(asUser(testStaff))).status).toBe(200);

      const realStarted = await request(app).post('/survey/sessions').set(asUser(realStaff))
        .send({ domain_code: 'LAB', domain_name: 'Lab' });
      const rid = realStarted.body.session.id;
      expect((await request(app).delete(`/my-assessments/${rid}`).set(asUser(realStaff))).status).toBe(404);
    });

    it('a submission with any response outside a test county is real', async () => {
      execute(
        `INSERT INTO user_assessment_responses (user_assessment_id, user_id, domain_code, competency_value,
           subcompetency_value, response_level, region_id) VALUES (?, ?, 'LAB', '1', '1.02', 2, ?)`,
        [testA, testStaff, real],
      );
      expect((await request(app).delete(`/my-assessments/${testA}`).set(asUser(testStaff))).status).toBe(404);
    });

    it('admins can delete test submissions from the review views; real ones 404', async () => {
      const list = await request(app).get('/admin/reviews?status=approved').set(asUser(admin));
      expect(list.status).toBe(200);
      const byId = new Map(list.body.reviews.map((r: { id: number; is_test: boolean }) => [r.id, r.is_test]));
      expect(byId.get(testA)).toBe(true);
      expect(byId.get(realA)).toBe(false);
      expect((await request(app).get(`/admin/reviews/${testA}`).set(asUser(admin))).body.assessment.is_test).toBe(true);

      expect((await request(app).delete(`/admin/reviews/${realA}`).set(asUser(admin))).status).toBe(404);
      expect(assessmentExists(realA)).toBe(true);
      expect((await request(app).delete(`/admin/reviews/${testA}`).set(asUser(admin))).status).toBe(200);
      expect(assessmentExists(testA)).toBe(false);
    });

    it('non-admin reviewers cannot delete', async () => {
      const fadmin = createUser({ role: 'facility_admin', facilityId: testFac });
      expect((await request(app).delete(`/admin/reviews/${testA}`).set(asUser(fadmin))).status).toBe(403);
      expect(assessmentExists(testA)).toBe(true);
    });
  });

  describe('admin bulk delete', () => {
    let testIds: number[], realA: number, draftId: number;

    beforeEach(async () => {
      const staff = respondents(2, testFac, test, testDist);
      testIds = staff.map(lastAssessment);
      const started = await request(app).post('/survey/sessions').set(asUser(staff[0]))
        .send({ domain_code: 'LAB', domain_name: 'Lab' });
      draftId = started.body.session.id;
      realA = lastAssessment(respondents(1, realFac, real, realDist)[0]);
    });

    it('lists every test assessment, any status, and nothing real', async () => {
      const res = await request(app).get('/admin/test-assessments').set(asUser(admin));
      expect(res.status).toBe(200);
      const ids = res.body.assessments.map((a: { id: number }) => a.id).sort();
      expect(ids).toEqual([...testIds, draftId].sort());
      expect(res.body.assessments.find((a: { id: number }) => a.id === draftId).status).toBe('in_progress');
    });

    it('deletes the selected test ids and skips real ones', async () => {
      const res = await request(app).post('/admin/test-assessments/delete').set(asUser(admin))
        .send({ ids: [testIds[0], realA, 99999] });
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ deleted: 1, skipped: 2 });
      expect(assessmentExists(testIds[0])).toBe(false);
      expect(responsesOf(testIds[0])).toHaveLength(0);
      expect(assessmentExists(testIds[1])).toBe(true);
      expect(assessmentExists(realA)).toBe(true);
    });

    it('all: true deletes every test assessment and nothing real', async () => {
      const res = await request(app).post('/admin/test-assessments/delete').set(asUser(admin)).send({ all: true });
      expect(res.body).toEqual({ deleted: 3, skipped: 0 });
      for (const id of [...testIds, draftId]) expect(assessmentExists(id)).toBe(false);
      expect(assessmentExists(realA)).toBe(true);
      expect(responsesOf(realA)).toHaveLength(1);
    });

    it('rejects a bad body and non-admins', async () => {
      expect((await request(app).post('/admin/test-assessments/delete').set(asUser(admin)).send({})).status).toBe(400);
      expect((await request(app).post('/admin/test-assessments/delete').set(asUser(admin))
        .send({ ids: ['1'] })).status).toBe(400);
      const fadmin = createUser({ role: 'facility_admin', facilityId: testFac });
      expect((await request(app).get('/admin/test-assessments').set(asUser(fadmin))).status).toBe(403);
      expect((await request(app).post('/admin/test-assessments/delete').set(asUser(fadmin))
        .send({ all: true })).status).toBe(403);
      expect(assessmentExists(testIds[0])).toBe(true);
    });
  });

  describe('one-click fill', () => {
    const SUBS = ['1.01', '1.02', '1.03'];

    beforeEach(() => {
      execute('DELETE FROM assessment_items');
      execute('DELETE FROM assessment_domains');
      execute("INSERT INTO assessment_domains (code, name, version) VALUES ('LAB', 'Laboratory', 1)");
      const [{ id }] = query<{ id: number }>("SELECT id FROM assessment_domains WHERE code = 'LAB'");
      SUBS.forEach((sub, i) => execute(
        `INSERT INTO assessment_items (domain_id, competency_value, competency_text, subcompetency_value, subcompetency_text,
           beginner, competent, proficient, expert, na, sort_order)
         VALUES (?, '1', 'Competency one', ?, ?, 'b', 'c', 'p', 'e', 'N/A', ?)`,
        [id, sub, `Sub ${sub}`, i],
      ));
    });

    const start = async (userId: number) =>
      (await request(app).post('/survey/sessions').set(asUser(userId)).send({ domain_code: 'LAB', domain_name: 'Laboratory' }))
        .body.session.id as number;

    it('is refused outside a test facility', async () => {
      const staff = createUser({ facilityId: realFac });
      const id = await start(staff);
      const res = await request(app).post(`/survey/sessions/${id}/autofill`).set(asUser(staff));
      expect(res.status).toBe(403);
    });

    it('answers every item, saves the draft, and complete writes every response', async () => {
      const staff = createUser({ facilityId: testFac });
      const id = await start(staff);
      const res = await request(app).post(`/survey/sessions/${id}/autofill`).set(asUser(staff));
      expect(res.status).toBe(200);
      const data = JSON.parse(res.body.survey_data) as Record<string, string>;
      expect(Object.keys(data).sort()).toEqual(SUBS.map((s) => `LAB-1-1-${s}`));
      for (const v of Object.values(data)) expect(['beginner', 'competent', 'proficient', 'expert', 'na']).toContain(v);
      const [saved] = query<{ survey_data: string }>('SELECT survey_data FROM user_assessments WHERE id = ?', [id]);
      expect(saved.survey_data).toBe(res.body.survey_data);

      const done = await request(app).post(`/survey/sessions/${id}/complete`).set(asUser(staff))
        .send({ survey_data: res.body.survey_data });
      expect(done.status).toBe(200);
      const rows = responsesOf(id);
      expect(rows).toHaveLength(SUBS.length);
      expect(rows.every((r) => r.region_id === test)).toBe(true);
    });

    it("can't fill another user's session", async () => {
      const owner = createUser({ facilityId: testFac });
      const id = await start(owner);
      const intruder = createUser({ facilityId: testFac });
      expect((await request(app).post(`/survey/sessions/${id}/autofill`).set(asUser(intruder))).status).toBe(404);
    });

    it('the user payload says whether the user is in a test facility', async () => {
      const inTest = createUser({ facilityId: testFac });
      const outside = createUser({ facilityId: realFac });
      expect((await request(app).get('/auth/me').set(asUser(inTest))).body.user.in_test_org).toBe(true);
      expect((await request(app).get('/auth/me').set(asUser(outside))).body.user.in_test_org).toBe(false);
    });
  });

  describe('admin guards', () => {
    it("a sub-county can't move between the test county and a real one", async () => {
      const into = await request(app).put(`/admin/districts/${realDist}`).set(asUser(admin)).send({ region_id: test });
      expect(into.status).toBe(400);
      const out = await request(app).put(`/admin/districts/${testDist}`).set(asUser(admin)).send({ region_id: real });
      expect(out.status).toBe(400);
      // Within the same side is fine.
      const other = createRegion('MWZ', 'Mwanza');
      expect((await request(app).put(`/admin/districts/${realDist}`).set(asUser(admin)).send({ region_id: other })).status)
        .toBe(200);
    });

    it("a facility can't move between test and real sub-counties", async () => {
      const into = await request(app).put(`/admin/facilities/${realFac}`).set(asUser(admin)).send({ district_id: testDist });
      expect(into.status).toBe(400);
      const out = await request(app).put(`/admin/facilities/${testFac}`).set(asUser(admin)).send({ district_id: realDist });
      expect(out.status).toBe(400);
      const testDist2 = createDistrict('TEST-SC-2', 'Test Sub-county 2', test);
      expect((await request(app).put(`/admin/facilities/${testFac}`).set(asUser(admin)).send({ district_id: testDist2 })).status)
        .toBe(200);
    });

    it('is_test is not writable through the regions CRUD', async () => {
      const created = await request(app).post('/admin/regions').set(asUser(admin)).send({ code: 'NEW', name: 'New', is_test: 1 });
      expect(created.status).toBe(201);
      await request(app).put(`/admin/regions/${test}`).set(asUser(admin)).send({ code: 'TEST', name: 'Sandbox', is_test: 0 });
      const flags = Object.fromEntries(
        query<{ code: string; name: string; is_test: number }>('SELECT code, name, is_test FROM regions').map((r) => [r.code, r]),
      );
      expect(flags.NEW.is_test).toBe(0);
      expect(flags.TEST).toMatchObject({ name: 'Sandbox', is_test: 1 });
    });
  });

  describe('setup workbook', () => {
    let testUser: number, lab: number;

    beforeEach(() => {
      lab = createDepartment('LAB', 'Laboratory', [realFac, testFac]);
      testUser = createUser({ facilityId: testFac, departmentId: lab, email: 'tester@example.test' });
      createCounty(test);
    });

    const sheet = (wb: ExcelJS.Workbook, name: string) => {
      const rows: unknown[] = [];
      (wb.getWorksheet(name) as ExcelJS.Worksheet).eachRow((r, n) => { if (n > 1) rows.push((r.values as unknown[])[1]); });
      return rows;
    };

    it('export leaves out test units and their users', async () => {
      const res = await request(app).get('/admin/setup/export').set(asUser(admin)).buffer(true).parse(binaryParser);
      const wb = await loadWorkbook(res.body as Buffer);
      expect(sheet(wb, 'Regions')).toEqual(['DSM']);
      expect(sheet(wb, 'Districts')).toEqual(['TMK']);
      expect(sheet(wb, 'Facilities')).toEqual(['F1']);
      expect(sheet(wb, 'Users')).toEqual(['boss@example.test']);
    });

    const preview = (buf: Buffer) =>
      request(app).post('/admin/setup/import/preview').set(asUser(admin)).set('Content-Type', XLSX_MIME).send(buf);
    const realOnly = (extra: { Regions?: string[][]; Users?: string[][] } = {}) => buildWorkbook({
      Regions: [['region_code', 'region_name'], ['DSM', 'Dar es Salaam'], ...(extra.Regions ?? [])],
      Districts: [['district_code', 'district_name', 'region_code'], ['TMK', 'Temeke', 'DSM']],
      Departments: [['department_code', 'department_name'], ['LAB', 'Laboratory']],
      Facilities: [['facility_code', 'facility_name', 'facility_type', 'district_code', 'department_codes'],
        ['F1', 'Temeke Hospital', '', 'TMK', 'LAB']],
      'Org Roles': [['role_code', 'role_name']],
      'Job Titles': [['title_code', 'title_name']],
      Users: [USERS_HEADER, userSheetRow(admin), ...(extra.Users ?? [])],
    });

    it('an import without the test units leaves them and their users untouched', async () => {
      const buf = await realOnly();
      const { body } = await preview(buf);
      expect(body.plan.canApply).toBe(true);
      const res = await request(app).post(`/admin/setup/import/apply?fingerprint=${body.plan.fingerprint}`)
        .set(asUser(admin)).set('Content-Type', XLSX_MIME).send(buf);
      expect(res.status).toBe(200);

      const archived = (table: string, id: number) =>
        query<{ archived_at: string | null }>(`SELECT archived_at FROM ${table} WHERE id = ?`, [id])[0].archived_at;
      expect(archived('regions', test)).toBeNull();
      expect(archived('districts', testDist)).toBeNull();
      expect(archived('facilities', testFac)).toBeNull();
      const [u] = query<{ is_enabled: number; facility_id: number }>('SELECT is_enabled, facility_id FROM users WHERE id = ?', [testUser]);
      expect(u).toMatchObject({ is_enabled: 1, facility_id: testFac });
    });

    it("a workbook can't claim a test unit's code or a test user's email", async () => {
      const buf = await realOnly({
        Regions: [['TEST', 'Hijack']],
        Users: [['tester@example.test', 'T', 'User', '999', 'NRC', 'staff', 'F1', 'LAB', '', '', '', '', '']],
      });
      const { body } = await preview(buf);
      expect(body.plan.canApply).toBe(false);
      const errors = JSON.stringify(body.plan.tabs.map((t: { errors: unknown[] }) => t.errors));
      expect(errors).toMatch(/reserved for the test/);
      expect(errors).toMatch(/belongs to a test user/);
    });
  });
});
