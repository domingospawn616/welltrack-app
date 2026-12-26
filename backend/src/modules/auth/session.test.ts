import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { prisma } from '../../shared/db/prisma.js';
import { verifyAccessToken } from './tokens.js';

const app = createApp({ authRateLimit: 1000 });
const account = { email: 'sam@example.com', password: 'correct horse', displayName: 'Sam' };

const cookieOf = (res: request.Response) => (res.headers['set-cookie'] as unknown as string[])[0]!;
const login = async () => cookieOf(await request(app).post('/api/auth/login').send(account));
const refresh = (cookie: string) => request(app).post('/api/auth/refresh').set('Cookie', cookie);

beforeAll(async () => {
  await request(app).post('/api/auth/register').send(account).expect(201);
});

describe('sessions', () => {
  it('sets a protected cookie and returns an access token for the user', async () => {
    const res = await request(app).post('/api/auth/login').send(account);
    expect(cookieOf(res)).toMatch(/HttpOnly/);
    expect(cookieOf(res)).toMatch(/SameSite=Strict/);
    expect(cookieOf(res)).toMatch(/Path=\/api\/auth/);
    const user = await prisma.user.findUniqueOrThrow({ where: { email: account.email } });
    expect(verifyAccessToken(res.body.accessToken)).toBe(user.id);
  });

  it('rotates the refresh token', async () => {
    const first = await login();
    const res = await refresh(first);
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTruthy();
    expect(cookieOf(res)).not.toBe(first);
  });

  it('ends the whole session when a used token is sent again', async () => {
    const first = await login();
    const second = cookieOf(await refresh(first));
    await refresh(first).expect(401);
    await refresh(second).expect(401);
  });

  it('does not accept a refresh token after logout', async () => {
    const cookie = await login();
    await request(app).post('/api/auth/logout').set('Cookie', cookie).expect(204);
    await refresh(cookie).expect(401);
  });

  it('rejects an expired or missing refresh token', async () => {
    const cookie = await login();
    await prisma.refreshToken.updateMany({ data: { expiresAt: new Date(0) } });
    await refresh(cookie).expect(401);
    await request(app).post('/api/auth/refresh').expect(401);
  });

  it('rejects an access token signed with another secret', () => {
    expect(verifyAccessToken(jwt.sign({}, 'x'.repeat(40), { subject: 'abc' }))).toBeUndefined();
  });
});

describe('rate limit', () => {
  it('blocks too many login attempts', async () => {
    const strict = createApp({ authRateLimit: 2 });
    const attempt = () => request(strict).post('/api/auth/login').send(account);
    await attempt().expect(200);
    await attempt().expect(200);
    await attempt().expect(429);
  });
});
