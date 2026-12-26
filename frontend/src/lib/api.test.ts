import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError, setAccessToken } from './api';

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

/** A fake backend in which only the newest token is accepted. */
let refreshStatus: number;
const fetchMock = vi.fn(async (url: string, init: RequestInit) => {
  if (url === '/api/auth/refresh') {
    return refreshStatus === 200
      ? json(200, { accessToken: 'new' })
      : json(refreshStatus, { error: 'Please log in again' });
  }
  if (url === '/api/auth/login') return json(401, { error: 'Wrong email or password' });
  const auth = (init.headers as Record<string, string>).Authorization;
  return auth === 'Bearer new' ? json(200, { ok: true }) : json(401, { error: 'Expired' });
});

const calls = (url: string) => fetchMock.mock.calls.filter(([called]) => called === url).length;

beforeEach(() => {
  refreshStatus = 200;
  fetchMock.mockClear();
  vi.stubGlobal('fetch', fetchMock);
  setAccessToken('expired');
});
afterEach(() => vi.unstubAllGlobals());

describe('api', () => {
  it('renews an expired token and repeats the request', async () => {
    await expect(api('/users/me')).resolves.toEqual({ ok: true });
    expect(calls('/api/auth/refresh')).toBe(1);
    expect(calls('/api/users/me')).toBe(2);
  });

  it('refreshes only once when several requests fail together', async () => {
    await Promise.all([api('/users/me'), api('/users/me'), api('/users/me')]);
    expect(calls('/api/auth/refresh')).toBe(1);
  });

  it('reports 401 when the session is over', async () => {
    refreshStatus = 401;
    await expect(api('/users/me')).rejects.toMatchObject({ status: 401 });
    expect(calls('/api/users/me')).toBe(1);
  });

  it('does not report a server problem as a logout', async () => {
    refreshStatus = 500;
    await expect(api('/users/me')).rejects.toMatchObject({ status: 500 });
  });

  it('can refresh again after a failed refresh', async () => {
    refreshStatus = 500;
    await expect(api('/users/me')).rejects.toBeInstanceOf(ApiError);
    refreshStatus = 200;
    await expect(api('/users/me')).resolves.toEqual({ ok: true });
  });

  it('does not refresh after a wrong password', async () => {
    await expect(api('/auth/login', { method: 'POST', body: {} })).rejects.toThrow(
      'Wrong email or password',
    );
    expect(calls('/api/auth/refresh')).toBe(0);
  });
});
