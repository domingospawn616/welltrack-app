import { rateLimit } from 'express-rate-limit';

/** Slows down password guessing and email spam. Counts per IP address. */
export const authRateLimit = (limit: number) =>
  rateLimit({
    windowMs: 15 * 60_000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many attempts. Please try again later.' },
  });
