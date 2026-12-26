import bcrypt from 'bcrypt';
import { z } from 'zod';
import { env } from '../../config/env.js';

// Fewer rounds in tests only, to keep them fast.
const rounds = env.NODE_ENV === 'test' ? 4 : 12;

// bcrypt ignores everything after 72 bytes, so longer passwords are rejected.
export const passwordSchema = z
  .string()
  .min(8, 'Use at least 8 characters')
  .refine((value) => Buffer.byteLength(value) <= 72, 'Password is too long');

export const hashPassword = (password: string) => bcrypt.hash(password, rounds);

const dummyHash = bcrypt.hashSync('no-such-user', rounds);

/** Compares even when there is no user, so response time does not reveal which emails exist. */
export async function verifyPassword(password: string, hash: string | undefined) {
  const matches = await bcrypt.compare(password, hash ?? dummyHash);
  return matches && hash !== undefined;
}
