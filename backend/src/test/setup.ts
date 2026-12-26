import { afterAll, beforeAll } from 'vitest';
import { prisma } from '../shared/db/prisma.js';
import { seedDefaults } from '../shared/db/seed.js';

beforeAll(async () => {
  // Deleting users cascades to everything they own. System symptoms and habits stay.
  await prisma.user.deleteMany();
  await seedDefaults(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
});
