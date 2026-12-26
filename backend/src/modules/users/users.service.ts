import type { z } from 'zod';
import { prisma } from '../../shared/db/prisma.js';
import { AppError } from '../../shared/errors/app-error.js';
import { verifyPassword } from '../auth/password.js';
import type { updateProfileSchema } from './users.schemas.js';

export const getUser = (userId: string) => prisma.user.findUniqueOrThrow({ where: { id: userId } });

export const updateProfile = (userId: string, data: z.infer<typeof updateProfileSchema>) =>
  prisma.user.update({ where: { id: userId }, data });

/**
 * Permanently deletes the account. The database cascades to every row the user owns.
 * @throws AppError 403 if the password is wrong. Not 401, which would tell the client that its
 * session has ended.
 */
export async function deleteAccount(userId: string, password: string) {
  const user = await getUser(userId);
  if (!(await verifyPassword(password, user.passwordHash))) {
    throw new AppError(403, 'Wrong password');
  }
  await prisma.user.delete({ where: { id: userId } });
}
