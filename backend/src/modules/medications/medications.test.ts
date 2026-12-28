import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { prisma } from '../../shared/db/prisma.js';
import { signUp } from '../../test/helpers.js';

const app = createApp({ authRateLimit: 1000 });
let ana: Awaited<ReturnType<typeof signUp>>;
let sam: typeof ana;

const list = async (user: typeof ana) =>
  (await user.get('/api/medications').expect(200)).body.medications as { id: string }[];
const create = async (user: typeof ana) =>
  (await user.post('/api/medications', { name: 'Ibuprofen', dosage: '400mg' }).expect(201)).body
    .medication.id as string;

beforeEach(async () => {
  await prisma.user.deleteMany();
  ana = await signUp(app, 'ana@example.com');
  sam = await signUp(app, 'sam@example.com');
});

describe('medications', () => {
  it('requires authentication', async () => {
    await request(app).get('/api/medications').expect(401);
  });

  it('creates, lists, updates and deletes', async () => {
    const id = await create(ana);
    expect(await list(ana)).toMatchObject([{ id, name: 'Ibuprofen', dosage: '400mg' }]);
    expect(await list(sam)).toEqual([]);
    const res = await ana.patch(`/api/medications/${id}`, { dosage: null }).expect(200);
    expect(res.body.medication).toMatchObject({ name: 'Ibuprofen', dosage: null });
    await ana.del(`/api/medications/${id}`).expect(204);
    expect(await prisma.medication.findUnique({ where: { id } })).toBeNull();
  });

  it('keeps a deleted medication that has logs, but stops listing it', async () => {
    const id = await create(ana);
    await prisma.medicationLog.create({
      data: { userId: ana.id, medicationId: id, taken: true, loggedAt: new Date() },
    });
    await ana.del(`/api/medications/${id}`).expect(204);
    expect(await list(ana)).toEqual([]);
    await ana.patch(`/api/medications/${id}`, { name: 'x' }).expect(404);
    expect(await prisma.medication.findUnique({ where: { id } })).toMatchObject({
      isActive: false,
    });
  });

  it('hides other users’ medications and rejects invalid input', async () => {
    const id = await create(ana);
    await sam.patch(`/api/medications/${id}`, { name: 'x' }).expect(404);
    await sam.del(`/api/medications/${id}`).expect(404);
    await ana.post('/api/medications', {}).expect(400);
    await ana.patch(`/api/medications/${id}`, { isActive: false }).expect(400);
  });
});
