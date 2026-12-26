import { describe, expect, it } from 'vitest';
import { prisma } from './prisma.js';
import { seedDefaults } from './seed.js';

describe('seedDefaults', () => {
  it('creates 11 symptoms and 5 habits, however often it runs', async () => {
    await seedDefaults(prisma);
    await seedDefaults(prisma);
    expect(await prisma.symptom.count({ where: { userId: null } })).toBe(11);
    expect(await prisma.habit.count({ where: { userId: null } })).toBe(5);
  });
});
