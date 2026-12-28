import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { prisma } from '../../shared/db/prisma.js';
import { signUp } from '../../test/helpers.js';

const app = createApp({ authRateLimit: 1000 });
let ana: Awaited<ReturnType<typeof signUp>>;
let sam: typeof ana;

const list = async (user: typeof ana) =>
  (await user.get('/api/habits').expect(200)).body.habits as {
    id: string;
    name: string;
    hidden: boolean;
  }[];
const create = async (user: typeof ana) =>
  (await user.post('/api/habits', { name: 'Walk', trackingType: 'duration' }).expect(201)).body
    .habit.id as string;

beforeEach(async () => {
  await prisma.user.deleteMany();
  ana = await signUp(app, 'ana@example.com');
  sam = await signUp(app, 'sam@example.com');
});

describe('habits', () => {
  it('lists built-in habits and only the user’s own', async () => {
    const own = await create(ana);
    const theirs = await create(sam);
    const ids = (await list(ana)).map((h) => h.id);
    expect(ids).toHaveLength(6);
    expect(ids).toContain(own);
    expect(ids).not.toContain(theirs);
  });

  it('updates the name and unit, but not the tracking type', async () => {
    const id = await create(ana);
    const res = await ana.patch(`/api/habits/${id}`, { name: 'Stroll', unit: 'minutes' });
    expect(res.body.habit).toMatchObject({ name: 'Stroll', unit: 'minutes' });
    await ana.patch(`/api/habits/${id}`, { trackingType: 'boolean' }).expect(400);
  });

  it('keeps a deleted habit that has logs', async () => {
    const id = await create(ana);
    await prisma.habitLog.create({
      data: { userId: ana.id, habitId: id, valueDuration: 20, loggedAt: new Date() },
    });
    await ana.del(`/api/habits/${id}`).expect(204);
    expect(await prisma.habit.findUnique({ where: { id } })).toMatchObject({ isActive: false });
  });

  it('hides a built-in habit for one user only', async () => {
    const builtIn = (await list(ana)).find((h) => h.name === 'Exercise')!.id;
    await ana.post(`/api/habits/${builtIn}/hide`).expect(204);
    expect((await list(ana)).find((h) => h.id === builtIn)?.hidden).toBe(true);
    expect((await list(sam)).find((h) => h.id === builtIn)?.hidden).toBe(false);
  });
});
