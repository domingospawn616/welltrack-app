import { prisma } from './shared/db/prisma.js';
import { seedDefaults } from './shared/db/seed.js';

await seedDefaults(prisma);
await prisma.$disconnect();
console.log('Default symptoms and habits are seeded.');
