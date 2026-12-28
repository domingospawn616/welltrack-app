import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from './app.js';
import { prisma } from './shared/db/prisma.js';
import { signUp } from './test/helpers.js';

// Every route that takes an id is listed here. Add new ones when you add a route.
const app = createApp({ authRateLimit: 1000 });
let ana: Awaited<ReturnType<typeof signUp>>;
let sam: typeof ana;
const sams: Record<string, string> = {};

async function create(url: string, body: object) {
  const res = await sam.post(url, body).expect(201);
  return (Object.values(res.body)[0] as { id: string }).id;
}

/** Everything Sam owns, to prove that nothing changed. */
const snapshot = () => {
  const where = { userId: sam.id };
  const orderBy = { id: 'asc' } as const;
  return Promise.all([
    prisma.symptom.findMany({ where, orderBy }),
    prisma.habit.findMany({ where, orderBy }),
    prisma.medication.findMany({ where, orderBy }),
    prisma.symptomLog.findMany({ where, orderBy }),
    prisma.moodLog.findMany({ where, orderBy }),
    prisma.medicationLog.findMany({ where, orderBy }),
    prisma.habitLog.findMany({ where, orderBy }),
    prisma.hiddenSymptom.findMany({ where }),
    prisma.hiddenHabit.findMany({ where }),
  ]);
};

beforeAll(async () => {
  await prisma.user.deleteMany();
  ana = await signUp(app, 'ana@example.com');
  sam = await signUp(app, 'sam@example.com');
  sams.symptoms = await create('/api/symptoms', { name: 'Rash' });
  sams.habits = await create('/api/habits', { name: 'Walk', trackingType: 'boolean' });
  sams.medications = await create('/api/medications', { name: 'Ibuprofen' });
  sams['symptom-logs'] = await create('/api/symptom-logs', {
    symptomId: sams.symptoms,
    severity: 5,
  });
  sams['mood-logs'] = await create('/api/mood-logs', { moodScore: 3 });
  sams['medication-logs'] = await create('/api/medication-logs', {
    medicationId: sams.medications,
    taken: true,
  });
  sams['habit-logs'] = await create('/api/habit-logs', {
    habitId: sams.habits,
    valueBoolean: true,
  });
});

describe('another user’s data', () => {
  it.each([
    ['patch', 'symptoms', '', { name: 'x' }],
    ['del', 'symptoms', '', undefined],
    ['post', 'symptoms', '/hide', undefined],
    ['del', 'symptoms', '/hide', undefined],
    ['patch', 'habits', '', { name: 'x' }],
    ['del', 'habits', '', undefined],
    ['post', 'habits', '/hide', undefined],
    ['del', 'habits', '/hide', undefined],
    ['patch', 'medications', '', { name: 'x' }],
    ['del', 'medications', '', undefined],
    ['patch', 'symptom-logs', '', { severity: 1 }],
    ['del', 'symptom-logs', '', undefined],
    ['patch', 'mood-logs', '', { moodScore: 1 }],
    ['del', 'mood-logs', '', undefined],
    ['patch', 'medication-logs', '', { taken: false }],
    ['del', 'medication-logs', '', undefined],
    ['patch', 'habit-logs', '', { valueBoolean: false }],
    ['del', 'habit-logs', '', undefined],
  ] as const)('cannot be reached: %s /%s/:id%s', async (method, resource, suffix, body) => {
    const before = await snapshot();
    await ana[method](`/api/${resource}/${sams[resource]}${suffix}`, body).expect(404);
    expect(await snapshot()).toEqual(before);
  });

  it.each([
    ['symptom-logs', 'symptomId', 'symptoms', { severity: 5 }],
    ['medication-logs', 'medicationId', 'medications', { taken: true }],
    ['habit-logs', 'habitId', 'habits', { valueBoolean: true }],
  ])('cannot be logged against: %s with %s', async (resource, field, owner, body) => {
    const before = await snapshot();
    await ana.post(`/api/${resource}`, { ...body, [field]: sams[owner] }).expect(404);
    expect(await snapshot()).toEqual(before);
  });

  it.each([
    'symptoms',
    'habits',
    'medications',
    'symptom-logs',
    'mood-logs',
    'medication-logs',
    'habit-logs',
  ])('is not listed: %s', async (resource) => {
    const res = await ana.get(`/api/${resource}`).expect(200);
    expect(JSON.stringify(res.body)).not.toContain(sams[resource]);
  });
});
