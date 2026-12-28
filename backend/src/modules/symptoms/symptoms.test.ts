import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { prisma } from '../../shared/db/prisma.js';
import { signUp } from '../../test/helpers.js';

const app = createApp({ authRateLimit: 1000 });
let ana: Awaited<ReturnType<typeof signUp>>;
let sam: typeof ana;
let builtInId: string;

const list = async (user: typeof ana) =>
  (await user.get('/api/symptoms').expect(200)).body.symptoms as {
    id: string;
    name: string;
    isCustom: boolean;
    hidden: boolean;
  }[];
const create = async (user: typeof ana, name: string) =>
  (await user.post('/api/symptoms', { name }).expect(201)).body.symptom.id as string;
const find = async (user: typeof ana, id: string) => (await list(user)).find((s) => s.id === id);

beforeEach(async () => {
  await prisma.user.deleteMany();
  ana = await signUp(app, 'ana@example.com');
  sam = await signUp(app, 'sam@example.com');
  builtInId = (await list(ana)).find((s) => s.name === 'Headache')!.id;
});

describe('symptoms', () => {
  it('requires authentication', async () => {
    await request(app).get('/api/symptoms').expect(401);
    await request(app).post('/api/symptoms').send({ name: 'x' }).expect(401);
  });

  it('lists built-in symptoms and only the user’s own', async () => {
    const own = await create(ana, 'Tinnitus');
    await create(sam, 'Rash');
    const names = (await list(ana)).map((s) => s.name);
    expect(names).toHaveLength(12);
    expect(names).not.toContain('Rash');
    expect(await find(ana, own)).toMatchObject({ isCustom: true, hidden: false });
  });

  it('updates and deletes an own symptom', async () => {
    const id = await create(ana, 'Tinnitus');
    const res = await ana.patch(`/api/symptoms/${id}`, { name: 'Ringing ears' }).expect(200);
    expect(res.body.symptom.name).toBe('Ringing ears');
    await ana.del(`/api/symptoms/${id}`).expect(204);
    expect(await prisma.symptom.findUnique({ where: { id } })).toBeNull();
  });

  it('keeps a deleted symptom that has logs, but stops listing it', async () => {
    const id = await create(ana, 'Tinnitus');
    await prisma.symptomLog.create({
      data: { userId: ana.id, symptomId: id, severity: 4, loggedAt: new Date() },
    });
    await ana.del(`/api/symptoms/${id}`).expect(204);
    expect(await find(ana, id)).toBeUndefined();
    expect(await prisma.symptom.findUnique({ where: { id } })).toMatchObject({ isActive: false });
  });

  it('hides a built-in symptom for one user only, and shows it again', async () => {
    await ana.post(`/api/symptoms/${builtInId}/hide`).expect(204);
    await ana.post(`/api/symptoms/${builtInId}/hide`).expect(204);
    expect((await find(ana, builtInId))?.hidden).toBe(true);
    expect((await find(sam, builtInId))?.hidden).toBe(false);
    await ana.del(`/api/symptoms/${builtInId}/hide`).expect(204);
    expect((await find(ana, builtInId))?.hidden).toBe(false);
  });

  it('protects built-in and other users’ symptoms', async () => {
    await ana.patch(`/api/symptoms/${builtInId}`, { name: 'Mine' }).expect(403);
    await ana.del(`/api/symptoms/${builtInId}`).expect(403);
    const theirs = await create(sam, 'Rash');
    await ana.patch(`/api/symptoms/${theirs}`, { name: 'Mine' }).expect(404);
    await ana.del(`/api/symptoms/${theirs}`).expect(404);
  });

  it('rejects invalid input', async () => {
    const id = await create(ana, 'Tinnitus');
    await ana.post('/api/symptoms', { name: '  ' }).expect(400);
    await ana.patch(`/api/symptoms/${id}`, {}).expect(400);
    await ana.patch(`/api/symptoms/${id}`, { userId: sam.id }).expect(400);
    await ana.del('/api/symptoms/not-an-id').expect(400);
  });
});
