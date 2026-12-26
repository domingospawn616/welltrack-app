import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

// Prisma 7 does not read .env by itself.
if (existsSync('.env')) process.loadEnvFile('.env');

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'tsx --env-file-if-exists=.env src/seed.ts' },
  // Not required for `prisma generate`, so a missing value must not fail here.
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
