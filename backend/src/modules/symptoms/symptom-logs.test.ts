import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { prisma } from '../../shared/db/prisma.js';
import { signUp } from '../../test/helpers.js';

const app = createApp({ authRateLimit: 1000 });
let ana: Awaited<ReturnType<typeof signUp>>;
let symptomId: string;

const add = (body: object = {}) =>
  ana.post('/api/symptom-logs', { symptomId, severity: 5, ...body });
const list = async (query = '') => (await ana.get(`/api/symptom-logs${query}`).expect(200)).body;

beforeEach(async () => {
  await prisma.user.deleteMany();
  ana = await signUp(app, 'ana@example.com', 'America/New_York');
  symptomId = (await ana.get('/api/symptoms')).body.symptoms[0].id;
});

describe('symptom logs', () => {
  it('requires authentication', async () => {
    await request(app).get('/api/symptom-logs').expect(401);
  });

  it('creates, updates and deletes a log', async () => {
    const res = await add({ notes: 'After lunch' }).expect(201);
    expect(res.body.symptomLog).toMatchObject({ severity: 5, notes: 'After lunch' });
    expect(res.body.symptomLog.symptom.name).toBeTruthy();
    const url = `/api/symptom-logs/${res.body.symptomLog.id as string}`;
    const updated = await ana.patch(url, { severity: 8, notes: null }).expect(200);
    expect(updated.body.symptomLog).toMatchObject({ severity: 8, notes: null });
    await ana.del(url).expect(204);
    expect((await list()).total).toBe(0);
  });

  it.each([0, 11, 2.5, '5'])('rejects severity %j', async (severity) => {
    await add({ severity }).expect(400);
  });

  it('accepts severity 1 and 10', async () => {
    await add({ severity: 1 }).expect(201);
    await add({ severity: 10 }).expect(201);
  });

  it('filters by calendar days in the user’s timezone', async () => {
    // 23:30 on the 27th and 00:30 on the 28th in New York.
    await add({ loggedAt: '2026-12-28T04:30:00Z', severity: 1 }).expect(201);
    await add({ loggedAt: '2026-12-28T05:30:00Z', severity: 2 }).expect(201);
    const day = await list('?startDate=2026-12-28&endDate=2026-12-28');
    expect(day.symptomLogs.map((log: { severity: number }) => log.severity)).toEqual([2]);
    expect((await list('?endDate=2026-12-27')).total).toBe(1);
  });

  it('paginates, newest first', async () => {
    for (const day of [1, 2, 3]) {
      await add({ loggedAt: `2026-12-0${day}T12:00:00Z`, severity: day }).expect(201);
    }
    const page = await list('?limit=2&offset=2');
    expect(page.total).toBe(3);
    expect(page.symptomLogs).toMatchObject([{ severity: 1 }]);
  });

  it('rejects bad queries, dates and symptoms', async () => {
    await ana.get('/api/symptom-logs?limit=101').expect(400);
    await ana.get('/api/symptom-logs?startDate=yesterday').expect(400);
    await add({ loggedAt: '2026-12-28 10:00' }).expect(400);
    await add({ symptomId: '00000000-0000-4000-8000-000000000000' }).expect(404);
  });
});
