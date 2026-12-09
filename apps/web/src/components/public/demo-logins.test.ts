import { describe, expect, it } from 'vitest';
import { toDemoLogins } from './demo-logins';

describe('toDemoLogins', () => {
  it('returns the logins from the API response', () => {
    const logins = [
      { role: 'admin', username: 'demo-admin', password: 'Demo12345!' },
      { role: 'staff', username: 'staff', password: 'LabDemo2026' },
    ];
    expect(toDemoLogins({ logins })).toEqual(logins);
  });

  it('is empty on a normal install or a failed request', () => {
    expect(toDemoLogins({ logins: [] })).toEqual([]);
    expect(toDemoLogins(null)).toEqual([]);
    expect(toDemoLogins({ error: 'Not found' })).toEqual([]);
  });

  it('drops malformed entries', () => {
    expect(toDemoLogins({ logins: [{ role: 'admin', username: 'a' }, null, 'x'] })).toEqual([]);
  });
});
