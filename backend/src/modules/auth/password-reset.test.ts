import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../app.js';
import { prisma } from '../../shared/db/prisma.js';
import { sendEmail } from '../../shared/email/send-email.js';
import { requestPasswordReset } from './password-reset.js';
import { hashToken } from './tokens.js';

vi.mock('../../shared/email/send-email.js', () => ({ sendEmail: vi.fn() }));
const send = vi.mocked(sendEmail);

const app = createApp({ authRateLimit: 1000 });
const account = { email: 'kim@example.com', password: 'correct horse', displayName: 'Kim' };

const forgot = (email: string) => request(app).post('/api/auth/forgot-password').send({ email });
const reset = (token: string, password = 'new password') =>
  request(app).post('/api/auth/reset-password').send({ token, password });
const login = (password: string) =>
  request(app).post('/api/auth/login').send({ email: account.email, password });

/** Asks for a reset and returns the token from the email, which is sent after the response. */
async function requestToken() {
  send.mockClear();
  await forgot(account.email).expect(202);
  await vi.waitFor(() => expect(send).toHaveBeenCalled());
  return send.mock.calls[0]![0].text.match(/#token=([\w-]+)/)![1]!;
}

beforeAll(async () => {
  await request(app).post('/api/auth/register').send(account).expect(201);
});

beforeEach(async () => {
  send.mockReset();
  await prisma.passwordResetToken.deleteMany();
});

describe('forgot password', () => {
  it('answers the same for a known and an unknown email', async () => {
    const unknown = await forgot('nobody@example.com');
    const known = await forgot(' KIM@example.com ');
    expect(unknown.status).toBe(202);
    expect(known.status).toBe(202);
    expect(unknown.body).toEqual(known.body);
    await vi.waitFor(() => expect(send).toHaveBeenCalled());
  });

  it('sends nothing and stores nothing for an unknown email', async () => {
    await requestPasswordReset('nobody@example.com');
    expect(send).not.toHaveBeenCalled();
    expect(await prisma.passwordResetToken.count()).toBe(0);
  });

  it('emails a link to the app and stores only a hash of the token', async () => {
    const token = await requestToken();
    expect(send.mock.calls[0]![0]).toMatchObject({ to: account.email });
    expect(send.mock.calls[0]![0].text).toContain('http://localhost:5173/reset-password#token=');
    const stored = await prisma.passwordResetToken.findFirstOrThrow();
    expect(stored.tokenHash).toBe(hashToken(token));
    expect(stored.tokenHash).not.toBe(token);
  });

  it('answers normally when the email cannot be sent', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    send.mockRejectedValue(new Error('provider down'));
    await forgot(account.email).expect(202);
    await vi.waitFor(() => expect(log).toHaveBeenCalled());
    log.mockRestore();
  });

  it('rejects an invalid email', async () => {
    await forgot('nope').expect(400);
  });
});

describe('reset password', () => {
  it('changes the password and ends existing sessions', async () => {
    const session = await login(account.password).expect(200);
    await reset(await requestToken()).expect(204);

    await login(account.password).expect(401);
    await login('new password').expect(200);
    await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', session.headers['set-cookie']!)
      .expect(401);
  });

  it('accepts a link only once', async () => {
    const token = await requestToken();
    await reset(token).expect(204);
    const again = await reset(token, 'another password');
    expect(again.status).toBe(400);
    await login('another password').expect(401);
  });

  it('lets only one of two simultaneous requests use a link', async () => {
    const token = await requestToken();
    const results = await Promise.all([reset(token), reset(token)]);
    expect(results.map((r) => r.status).sort()).toEqual([204, 400]);
  });

  it('rejects an expired link', async () => {
    const token = await requestToken();
    await prisma.passwordResetToken.updateMany({ data: { expiresAt: new Date(0) } });
    await reset(token).expect(400);
  });

  it('rejects an older link after a newer one is requested', async () => {
    const older = await requestToken();
    const newer = await requestToken();
    await reset(older).expect(400);
    await reset(newer).expect(204);
  });

  it('rejects a made-up token', async () => {
    await reset('made-up').expect(400);
  });

  it.each([
    ['short', 'short'],
    ['too long', 'é'.repeat(37)],
  ])('rejects a %s password without using up the link', async (_name, password) => {
    const token = await requestToken();
    await reset(token, password).expect(400);
    await reset(token).expect(204);
  });
});

describe('rate limit', () => {
  it('blocks too many requests, without counting login attempts', async () => {
    const strict = createApp({ authRateLimit: 2 });
    const attempt = () =>
      request(strict).post('/api/auth/forgot-password').send({ email: 'nobody@example.com' });
    const badLogin = () => request(strict).post('/api/auth/login').send({});
    await badLogin();
    await badLogin();
    await badLogin().expect(429);
    await attempt().expect(202);
    await attempt().expect(202);
    await attempt().expect(429);
  });
});
