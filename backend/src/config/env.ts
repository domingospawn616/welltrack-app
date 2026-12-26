import { z } from 'zod';

// Read and check all settings once, so a missing value fails at startup and not during a request.
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1),
});

export const env = schema.parse(process.env);
