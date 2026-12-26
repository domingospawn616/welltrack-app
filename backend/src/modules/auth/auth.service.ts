import type { z } from 'zod';
import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../shared/db/prisma.js';
import { AppError } from '../../shared/errors/app-error.js';
import type { loginSchema, registerSchema } from './auth.schemas.js';
import { hashPassword, verifyPassword } from './password.js';

export async function register({ password, ...data }: z.infer<typeof registerSchema>) {
  try {
    return await prisma.user.create({
      data: { ...data, passwordHash: await hashPassword(password) },
    });
  } catch (error) {
    // P2002 = unique constraint. Relying on it avoids a race between "check" and "create".
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new AppError(409, 'This email is already registered');
    }
    throw error;
  }
}

export async function login({ email, password }: z.infer<typeof loginSchema>) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!(await verifyPassword(password, user?.passwordHash)) || !user) {
    throw new AppError(401, 'Wrong email or password');
  }
  return user;
}
