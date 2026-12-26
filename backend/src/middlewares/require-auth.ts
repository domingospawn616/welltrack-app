import type { RequestHandler } from 'express';
import { verifyAccessToken } from '../modules/auth/tokens.js';
import { prisma } from '../shared/db/prisma.js';
import { AppError } from '../shared/errors/app-error.js';

export const requireAuth: RequestHandler = async (req, _res, next) => {
  const [scheme, token] = req.headers.authorization?.split(' ') ?? [];
  const userId = scheme === 'Bearer' && token ? verifyAccessToken(token) : undefined;
  // The lookup stops a token from working after its account has been deleted.
  const user = userId
    ? await prisma.user.findUnique({ where: { id: userId }, select: { id: true } })
    : null;
  if (!user) throw new AppError(401, 'Authentication required');
  req.userId = user.id;
  next();
};
