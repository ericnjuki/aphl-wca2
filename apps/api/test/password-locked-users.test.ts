import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import env from '../src/config/env';
import { execute, query } from '../src/db/database';
import authRouter from '../src/routes/auth';
import { errorHandler } from '../src/middleware/errorHandler';
import { initTestDb, resetDb, testApp, asUser, createUser } from './helpers';

const app = testApp();

// Login and a successful password change need a session that can regenerate
// and save; testApp's fake one can't.
function loginApp(): express.Express {
  const a = express();
  a.use(express.json());
  a.use((req, _res, next) => {
    const uid = req.header('x-test-user');
    const session: Record<string, unknown> = {
      ...(uid ? { userId: Number(uid) } : {}),
      regenerate: (cb: (err?: unknown) => void) => cb(),
      save: (cb: (err?: unknown) => void) => cb(),
    };
    (req as unknown as { session: unknown }).session = session;
    next();
  });
  a.use('/auth', authRouter);
  a.use(errorHandler);
  return a;
}

const userName = (id: number) =>
  query<{ user_name: string }>('SELECT user_name FROM users WHERE id = ?', [id])[0].user_name;

async function setPassword(id: number, password: string, firstLogin = false): Promise<void> {
  execute('UPDATE users SET password = ?, is_first_login = ? WHERE id = ?',
    [await bcrypt.hash(password, 4), firstLogin ? 1 : 0, id]);
}

describe('PASSWORD_LOCKED_USERS', () => {
  beforeAll(initTestDb);
  beforeEach(() => {
    resetDb();
    env.passwordLockedUsers.clear();
  });

  it('refuses a password change for a locked user', async () => {
    const id = createUser();
    await setPassword(id, 'Original123!');
    env.passwordLockedUsers.add(userName(id));

    const res = await request(app).post('/auth/change-password').set(asUser(id))
      .send({ current_password: 'Original123!', new_password: 'Changed123!' });
    expect(res.status).toBe(403);
    expect(res.body.error ?? res.body.message).toMatch(/disabled/i);
    expect(await bcrypt.compare('Original123!',
      query<{ password: string }>('SELECT password FROM users WHERE id = ?', [id])[0].password)).toBe(true);
  });

  it('matches usernames case-insensitively', async () => {
    const id = createUser();
    await setPassword(id, 'Original123!');
    execute('UPDATE users SET user_name = ? WHERE id = ?', ['Staff', id]);
    env.passwordLockedUsers.add('staff');

    const res = await request(app).post('/auth/change-password').set(asUser(id))
      .send({ current_password: 'Original123!', new_password: 'Changed123!' });
    expect(res.status).toBe(403);
  });

  it('leaves other users able to change their password', async () => {
    const locked = createUser();
    const other = createUser();
    await setPassword(other, 'Original123!');
    env.passwordLockedUsers.add(userName(locked));

    const res = await request(loginApp()).post('/auth/change-password').set(asUser(other))
      .send({ current_password: 'Original123!', new_password: 'Changed123!' });
    expect(res.status).toBe(200);
  });

  it('never asks a locked user to change their password at login', async () => {
    const id = createUser();
    await setPassword(id, 'Temp12345!', true); // e.g. just reset by an admin
    env.passwordLockedUsers.add(userName(id));

    const res = await request(loginApp()).post('/auth/login')
      .send({ login: userName(id), password: 'Temp12345!' });
    expect(res.status).toBe(200);
    expect(res.body.requirePasswordChange).toBe(false);
  });

  it('still asks an unlocked first-login user to change their password', async () => {
    const id = createUser();
    await setPassword(id, 'Temp12345!', true);

    const res = await request(loginApp()).post('/auth/login')
      .send({ login: userName(id), password: 'Temp12345!' });
    expect(res.body.requirePasswordChange).toBe(true);
  });

  it('lets an admin reset a locked user\'s password', async () => {
    const admin = createUser({ role: 'admin' });
    const id = createUser();
    env.passwordLockedUsers.add(userName(id));

    const res = await request(app).post(`/admin/users/${id}/reset-password`).set(asUser(admin));
    expect(res.status).toBe(200);
    expect(typeof res.body.temp_password).toBe('string');
  });
});
