import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { prisma } from '../../shared/db/prisma.js';
import { signUp } from '../../test/helpers.js';

const app = createApp({ authRateLimit: 1000 });
let ana: Awaited<ReturnType<typeof signUp>>;
let medicationId: string;

beforeEach(async () => {
  await prisma.user.deleteMany();
  ana = await signUp(app, 'ana@example.com');
  medicationId = (await ana.post('/api/medications', { name: 'Ibuprofen' })).body.medication.id;
});

describe('medication logs', () => {
  it('requires authentication', async () => {
    await request(app).get('/api/medication-logs').expect(401);
  });

  it('creates, filters, updates and deletes', async () => {
    const res = await ana
      .post('/api/medication-logs', { medicationId, taken: true, loggedAt: '2026-12-20T08:00:00Z' })
      .expect(201);
    expect(res.body.medicationLog).toMatchObject({
      taken: true,
      medication: { name: 'Ibuprofen' },
    });
    const url = `/api/medication-logs/${res.body.medicationLog.id as string}`;
    const day = await ana.get('/api/medication-logs?startDate=2026-12-20&endDate=2026-12-20');
    expect(day.body.medicationLogs).toHaveLength(1);
    const updated = await ana.patch(url, { taken: false, notes: 'Forgot' }).expect(200);
    expect(updated.body.medicationLog).toMatchObject({ taken: false, notes: 'Forgot' });
    await ana.del(url).expect(204);
  });

  it('rejects invalid input', async () => {
    await ana.post('/api/medication-logs', { medicationId }).expect(400);
    await ana.post('/api/medication-logs', { medicationId, taken: 'yes' }).expect(400);
  });

  it('cannot log a deleted medication', async () => {
    await ana.del(`/api/medications/${medicationId}`).expect(204);
    await ana.post('/api/medication-logs', { medicationId, taken: true }).expect(404);
  });
});
