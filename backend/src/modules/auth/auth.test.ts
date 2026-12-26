import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { prisma } from '../../shared/db/prisma.js';

const app = createApp({ authRateLimit: 1000 });
const account = { email: 'ana@example.com', password: 'correct horse', displayName: 'Ana' };
const register = (body: object = account) => request(app).post('/api/auth/register').send(body);
const login = (email: string, password: string) =>
  request(app).post('/api/auth/login').send({ email, password });

describe('register', () => {
  it('creates a user, stores a hash and never returns it', async () => {
    const res = await register();
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ email: 'ana@example.com', timezone: 'UTC' });
    expect(JSON.stringify(res.body)).not.toMatch(/password|hash|\$2b\$/i);

    const stored = await prisma.user.findUniqueOrThrow({ where: { email: account.email } });
    expect(stored.passwordHash).not.toBe(account.password);
  });

  it('rejects a duplicate email, ignoring case', async () => {
    const res = await register({ ...account, email: ' ANA@example.com ' });
    expect(res.status).toBe(409);
  });

  it.each([
    ['a bad email', { email: 'nope' }],
    ['a short password', { password: 'short' }],
    ['a password over 72 bytes', { password: 'é'.repeat(37) }],
    ['an unknown timezone', { timezone: 'Mars/Base' }],
    ['an empty name', { displayName: '  ' }],
  ])('rejects %s', async (_name, change) => {
    const res = await register({ ...account, email: 'new@example.com', ...change });
    expect(res.status).toBe(400);
  });
});

describe('login', () => {
  it('accepts the right password', async () => {
    const res = await login('Ana@example.com', account.password);
    expect(res.status).toBe(200);
    expect(res.body.user.displayName).toBe('Ana');
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const wrong = await login(account.email, 'wrong password');
    const unknown = await login('nobody@example.com', 'wrong password');
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(unknown.body).toEqual(wrong.body);
  });
});
