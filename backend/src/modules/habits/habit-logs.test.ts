import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { prisma } from '../../shared/db/prisma.js';
import { signUp } from '../../test/helpers.js';

const app = createApp({ authRateLimit: 1000 });
let ana: Awaited<ReturnType<typeof signUp>>;
let habits: Record<string, string>;

const cases = [
  ['Exercise', 'valueBoolean', false],
  ['Water Intake', 'valueNumeric', 0],
  ['Sleep Duration', 'valueDuration', 450],
] as const;

beforeEach(async () => {
  await prisma.user.deleteMany();
  ana = await signUp(app, 'ana@example.com');
  const list = (await ana.get('/api/habits')).body.habits as { id: string; name: string }[];
  habits = Object.fromEntries(list.map((habit) => [habit.name, habit.id]));
});

describe('habit logs', () => {
  it('requires authentication', async () => {
    await request(app).get('/api/habit-logs').expect(401);
  });

  it.each(cases)('%s accepts only %s', async (name, field, value) => {
    const habitId = habits[name];
    const res = await ana.post('/api/habit-logs', { habitId, [field]: value }).expect(201);
    expect(res.body.habitLog[field]).toBe(value);
    const url = `/api/habit-logs/${res.body.habitLog.id as string}`;

    for (const [, other, otherValue] of cases.filter(([, f]) => f !== field)) {
      await ana.post('/api/habit-logs', { habitId, [other]: otherValue }).expect(400);
      await ana
        .post('/api/habit-logs', { habitId, [field]: value, [other]: otherValue })
        .expect(400);
      await ana.patch(url, { [other]: otherValue }).expect(400);
    }
    await ana.post('/api/habit-logs', { habitId }).expect(400);
    await ana.patch(url, { notes: 'ok' }).expect(200);
  });

  it.each([
    ['Water Intake', { valueNumeric: -1 }],
    ['Sleep Duration', { valueDuration: 1441 }],
    ['Sleep Duration', { valueDuration: 1.5 }],
  ])('rejects %s %j', async (name, value) => {
    await ana.post('/api/habit-logs', { habitId: habits[name], ...value }).expect(400);
  });

  it('lists and deletes logs', async () => {
    const res = await ana.post('/api/habit-logs', { habitId: habits.Exercise, valueBoolean: true });
    expect((await ana.get('/api/habit-logs')).body.habitLogs).toHaveLength(1);
    await ana.del(`/api/habit-logs/${res.body.habitLog.id as string}`).expect(204);
    expect((await ana.get('/api/habit-logs')).body.habitLogs).toEqual([]);
  });
});
