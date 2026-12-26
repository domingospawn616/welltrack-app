import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { prisma } from '../../shared/db/prisma.js';

const app = createApp({ authRateLimit: 1000 });
const password = 'correct horse';

async function register(email: string) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ email, password, displayName: 'Ana' })
    .expect(201);
  return { id: res.body.user.id as string, auth: `Bearer ${res.body.accessToken as string}` };
}

/** Puts one row in every table that belongs to a user, including logs of custom items. */
async function addData(userId: string) {
  const loggedAt = new Date();
  const symptom = await prisma.symptom.create({ data: { userId, name: 'Custom symptom' } });
  const habit = await prisma.habit.create({
    data: { userId, name: 'Custom habit', trackingType: 'boolean' },
  });
  const medication = await prisma.medication.create({ data: { userId, name: 'Medication' } });
  const system = {
    symptom: await prisma.symptom.findFirstOrThrow({ where: { userId: null } }),
    habit: await prisma.habit.findFirstOrThrow({ where: { userId: null } }),
  };
  await prisma.hiddenSymptom.create({ data: { userId, symptomId: system.symptom.id } });
  await prisma.hiddenHabit.create({ data: { userId, habitId: system.habit.id } });
  await prisma.symptomLog.create({
    data: { userId, symptomId: symptom.id, severity: 5, loggedAt },
  });
  await prisma.moodLog.create({ data: { userId, moodScore: 3, loggedAt } });
  await prisma.medicationLog.create({
    data: { userId, medicationId: medication.id, taken: true, loggedAt },
  });
  await prisma.habitLog.create({
    data: { userId, habitId: habit.id, valueBoolean: true, loggedAt },
  });
  await prisma.passwordResetToken.create({
    data: { userId, tokenHash: `hash-${userId}`, expiresAt: loggedAt },
  });
}

/** Rows per table for one user. Registering has already created a refresh token. */
async function countRows(userId: string) {
  const where = { userId };
  return {
    users: await prisma.user.count({ where: { id: userId } }),
    symptoms: await prisma.symptom.count({ where }),
    hiddenSymptoms: await prisma.hiddenSymptom.count({ where }),
    symptomLogs: await prisma.symptomLog.count({ where }),
    moodLogs: await prisma.moodLog.count({ where }),
    medications: await prisma.medication.count({ where }),
    medicationLogs: await prisma.medicationLog.count({ where }),
    habits: await prisma.habit.count({ where }),
    hiddenHabits: await prisma.hiddenHabit.count({ where }),
    habitLogs: await prisma.habitLog.count({ where }),
    refreshTokens: await prisma.refreshToken.count({ where }),
    passwordResetTokens: await prisma.passwordResetToken.count({ where }),
  };
}

let ana: Awaited<ReturnType<typeof register>>;
const me = () => request(app).get('/api/users/me').set('Authorization', ana.auth);
const update = (body: object) =>
  request(app).patch('/api/users/me').set('Authorization', ana.auth).send(body);
const remove = (body?: object) =>
  request(app).delete('/api/users/me').set('Authorization', ana.auth).send(body);

beforeEach(async () => {
  await prisma.user.deleteMany();
  ana = await register('ana@example.com');
});

describe('authentication', () => {
  it.each(['get', 'patch', 'delete'] as const)('is required for %s', async (method) => {
    await request(app)[method]('/api/users/me').expect(401);
    await request(app)[method]('/api/users/me').set('Authorization', 'Bearer nonsense').expect(401);
  });
});

describe('profile', () => {
  it('returns the user without the password hash', async () => {
    const res = await me().expect(200);
    expect(res.body.user).toMatchObject({ id: ana.id, email: 'ana@example.com', timezone: 'UTC' });
    expect(res.body.user).not.toHaveProperty('passwordHash');
  });

  it('changes the name and timezone of this user only', async () => {
    const other = await register('sam@example.com');
    const res = await update({ displayName: ' Ana B ', timezone: 'Europe/Lisbon' }).expect(200);
    expect(res.body.user).toMatchObject({ displayName: 'Ana B', timezone: 'Europe/Lisbon' });
    const untouched = await prisma.user.findUniqueOrThrow({ where: { id: other.id } });
    expect(untouched).toMatchObject({ displayName: 'Ana', timezone: 'UTC' });
  });

  it('keeps fields that were not sent', async () => {
    await update({ timezone: 'Europe/Lisbon' }).expect(200);
    const res = await update({ displayName: 'Bea' }).expect(200);
    expect(res.body.user.timezone).toBe('Europe/Lisbon');
  });

  it.each([
    ['nothing', {}],
    ['an empty name', { displayName: '  ' }],
    ['an unknown timezone', { timezone: 'Mars/Base' }],
    ['an email', { displayName: 'Ana', email: 'new@example.com' }],
  ])('rejects %s', async (_label, body) => {
    await update(body).expect(400);
  });
});

describe('delete account', () => {
  it('removes all of that user’s rows and nobody else’s', async () => {
    const other = await register('sam@example.com');
    await addData(ana.id);
    await addData(other.id);
    const before = await countRows(other.id);
    expect(Object.values(await countRows(ana.id))).not.toContain(0);

    const res = await remove({ password }).expect(204);

    expect(res.headers['set-cookie']?.[0]).toMatch(/^refresh_token=;/);
    expect(Object.values(await countRows(ana.id)).every((count) => count === 0)).toBe(true);
    expect(await countRows(other.id)).toEqual(before);
    await me().expect(401);
  });

  it('keeps the account if the password is wrong or missing', async () => {
    await remove({ password: 'wrong password' }).expect(403);
    await remove().expect(400);
    await me().expect(200);
  });

  it('limits password guesses', async () => {
    const strict = createApp({ authRateLimit: 1 });
    const attempt = () =>
      request(strict)
        .delete('/api/users/me')
        .set('Authorization', ana.auth)
        .send({ password: 'wrong password' });
    await attempt().expect(403);
    await attempt().expect(429);
  });
});
