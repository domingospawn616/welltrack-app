import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { prisma } from '../../shared/db/prisma.js';
import { signUp } from '../../test/helpers.js';

const app = createApp({ authRateLimit: 1000 });
let ana: Awaited<ReturnType<typeof signUp>>;

beforeEach(async () => {
  await prisma.user.deleteMany();
  ana = await signUp(app, 'ana@example.com');
});

describe('mood logs', () => {
  it('requires authentication', async () => {
    await request(app).get('/api/mood-logs').expect(401);
  });

  it('creates, filters, updates and deletes', async () => {
    const res = await ana
      .post('/api/mood-logs', { moodScore: 4, energyLevel: 2, loggedAt: '2026-12-20T10:00:00Z' })
      .expect(201);
    const url = `/api/mood-logs/${res.body.moodLog.id as string}`;
    expect((await ana.get('/api/mood-logs?startDate=2026-12-21')).body.moodLogs).toEqual([]);
    expect((await ana.get('/api/mood-logs')).body.moodLogs).toHaveLength(1);
    const updated = await ana.patch(url, { energyLevel: null, stressLevel: 5 }).expect(200);
    expect(updated.body.moodLog).toMatchObject({
      moodScore: 4,
      energyLevel: null,
      stressLevel: 5,
    });
    await ana.del(url).expect(204);
  });

  it.each([
    { moodScore: 0 },
    { moodScore: 6 },
    { moodScore: 3, energyLevel: 6 },
    { moodScore: 3, stressLevel: 0 },
    {},
  ])('rejects %j', async (body) => {
    await ana.post('/api/mood-logs', body).expect(400);
  });
});
