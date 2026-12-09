import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import env from '../src/config/env';
import { execute, query } from '../src/db/database';
import authRouter from '../src/routes/auth';
import { errorHandler } from '../src/middleware/errorHandler';
import { ensureDemoAdmin } from '../src/lib/demo-admin';
import { XLSX_MIME } from '../src/lib/workbook/xlsx';
import {
  initTestDb, resetDb, testApp, asUser, createUser, buildWorkbook, USERS_HEADER, userSheetRow,
} from './helpers';

const app = testApp();
const demo = env.demoAdmin as { username: string; password: string };
const savedDemoData = env.demoData;

// Login and a successful password change need a session that can regenerate and save.
function loginApp(): express.Express {
  const a = express();
  a.use(express.json());
  a.use((req, _res, next) => {
    const uid = req.header('x-test-user');
    (req as unknown as { session: unknown }).session = {
      ...(uid ? { userId: Number(uid) } : {}),
      regenerate: (cb: (err?: unknown) => void) => cb(),
      save: (cb: (err?: unknown) => void) => cb(),
    };
    next();
  });
  a.use('/auth', authRouter);
  a.use(errorHandler);
  return a;
}

type Row = { id: number; role: string; is_enabled: number; is_first_login: number; password: string };
const demoRow = (): Row | undefined =>
  query<Row & Record<string, unknown>>('SELECT * FROM users WHERE user_name = ?', ['demo-admin'])[0];

describe('DEMO_ADMIN_USERNAME / DEMO_ADMIN_PASSWORD', () => {
  beforeAll(initTestDb);
  beforeEach(() => {
    resetDb();
    demo.username = 'demo-admin';
    demo.password = 'Demo12345!';
    (env as { demoData: string }).demoData = '';
  });
  afterAll(() => {
    demo.username = '';
    demo.password = '';
    (env as { demoData: string }).demoData = savedDemoData;
  });

  it('does nothing when not configured', async () => {
    demo.username = '';
    await ensureDemoAdmin();
    expect(demoRow()).toBeUndefined();
    const res = await request(app).get('/auth/demo-logins');
    expect(res.body.logins).toEqual([]);
  });

  it('creates an enabled admin with the configured password, listed on the Users page', async () => {
    await ensureDemoAdmin();
    const row = demoRow()!;
    expect(row).toMatchObject({ role: 'admin', is_enabled: 1, is_first_login: 0 });
    expect(await bcrypt.compare('Demo12345!', row.password)).toBe(true);

    const admin = createUser({ role: 'admin' });
    const users = await request(app).get('/admin/users').set(asUser(admin));
    expect(users.body.users.map((u: { user_name: string }) => u.user_name)).toContain('demo-admin');
  });

  it('repairs the account at startup if it was changed', async () => {
    await ensureDemoAdmin();
    execute("UPDATE users SET password = 'x', role = 'staff', is_enabled = 0, is_first_login = 1 WHERE user_name = ?",
      ['demo-admin']);
    await ensureDemoAdmin();
    const row = demoRow()!;
    expect(row).toMatchObject({ role: 'admin', is_enabled: 1, is_first_login: 0 });
    expect(await bcrypt.compare('Demo12345!', row.password)).toBe(true);
  });

  it('signs in without a forced password change and cannot change its password', async () => {
    await ensureDemoAdmin();
    const login = await request(loginApp()).post('/auth/login').send({ login: 'demo-admin', password: 'Demo12345!' });
    expect(login.status).toBe(200);
    expect(login.body.requirePasswordChange).toBe(false);

    const change = await request(app).post('/auth/change-password').set(asUser(demoRow()!.id))
      .send({ current_password: 'Demo12345!', new_password: 'Changed123!' });
    expect(change.status).toBe(403);
  });

  it('refuses edits and password resets of the demo admin, but not of other users', async () => {
    await ensureDemoAdmin();
    const id = demoRow()!.id;
    const other = createUser();
    const admin = createUser({ role: 'admin' });

    const demote = await request(app).put(`/admin/users/${id}`).set(asUser(admin)).send({ role: 'staff' });
    expect(demote.status).toBe(403);
    const disable = await request(app).put(`/admin/users/${id}`).set(asUser(admin)).send({ is_enabled: false });
    expect(disable.status).toBe(403);
    const reset = await request(app).post(`/admin/users/${id}/reset-password`).set(asUser(admin));
    expect(reset.status).toBe(403);
    expect(demoRow()).toMatchObject({ role: 'admin', is_enabled: 1 });

    // The demo admin itself can still manage everyone else.
    const resetOther = await request(app).post(`/admin/users/${other}/reset-password`).set(asUser(id));
    expect(resetOther.status).toBe(200);
  });

  it('leaves the demo admin untouched when a setup import demotes or disables it', async () => {
    await ensureDemoAdmin();
    const id = demoRow()!.id;
    const admin = createUser({ role: 'admin' });
    const row = userSheetRow(id);
    row[5] = 'national'; // system_role (fork: staff would need a facility)
    row[12] = 'disabled'; // status (fork sheet has district_codes at 11)
    const buf = await buildWorkbook({ Users: [USERS_HEADER, userSheetRow(admin), row] });

    const preview = await request(app).post('/admin/setup/import/preview').set(asUser(admin))
      .set('Content-Type', XLSX_MIME).send(buf);
    expect(preview.status).toBe(200);
    const applied = await request(app).post(`/admin/setup/import/apply?fingerprint=${preview.body.plan.fingerprint}`)
      .set(asUser(admin)).set('Content-Type', XLSX_MIME).send(buf);
    expect(applied.status).toBe(200);
    expect(demoRow()).toMatchObject({ role: 'admin', is_enabled: 1 });
  });

  it('lists the demo logins for the login page', async () => {
    await ensureDemoAdmin();
    const res = await request(app).get('/auth/demo-logins');
    expect(res.status).toBe(200);
    expect(res.body.logins).toEqual([{ role: 'admin', username: 'demo-admin', password: 'Demo12345!' }]);
  });

  it('adds the DEMO_DATA staff and monitor logins when they exist', async () => {
    (env as { demoData: string }).demoData = 'seed';
    createUser({ email: 'staff@demo.invalid' });
    execute("UPDATE users SET user_name = 'staff' WHERE email = 'staff@demo.invalid'");
    const res = await request(app).get('/auth/demo-logins');
    // No demo admin yet (ensureDemoAdmin not run), only the seeded staff login.
    expect(res.body.logins).toEqual([{ role: 'staff', username: 'staff', password: 'LabDemo2026' }]);
  });
});
