import { z } from 'zod';

// An empty line such as `RESEND_API_KEY=` in .env counts as not set.
const optional = z.preprocess((value) => value || undefined, z.string().optional());

// Read and check all settings once, so a missing value fails at startup and not during a request.
const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    DATABASE_URL: z.string().min(1),
    JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
    // Where the web app runs. Used for links in emails.
    APP_URL: z.url().default('http://localhost:5173'),
    RESEND_API_KEY: optional,
    EMAIL_FROM: optional,
  })
  .refine((value) => !value.RESEND_API_KEY || value.EMAIL_FROM, {
    path: ['EMAIL_FROM'],
    message: 'EMAIL_FROM is required when RESEND_API_KEY is set',
  });

export const env = schema.parse(process.env);
