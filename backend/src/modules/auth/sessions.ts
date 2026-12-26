import { randomUUID } from 'node:crypto';
import { prisma } from '../../shared/db/prisma.js';
import { AppError } from '../../shared/errors/app-error.js';
import { hashToken, randomToken, REFRESH_TOKEN_DAYS, signAccessToken } from './tokens.js';

// A "family" is one login and all the refresh tokens that replaced each other after it.
export async function startSession(userId: string, familyId: string = randomUUID()) {
  const refreshToken = randomToken();
  await prisma.refreshToken.create({
    data: {
      userId,
      familyId,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_DAYS * 86_400_000),
    },
  });
  return { refreshToken, accessToken: signAccessToken(userId) };
}

const revokeFamily = (familyId: string) =>
  prisma.refreshToken.updateMany({
    where: { familyId, revokedAt: null },
    data: { revokedAt: new Date() },
  });

const sessionExpired = () => new AppError(401, 'Please log in again');

/** Rotation: every refresh token works once. */
export async function rotateSession(token: string) {
  const current = await prisma.refreshToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!current || current.expiresAt < new Date()) throw sessionExpired();

  // Revoke and check in one statement, so two requests cannot both use the same token.
  const { count } = await prisma.refreshToken.updateMany({
    where: { id: current.id, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  if (count === 0) {
    // A used token came back: it may have been stolen, so end the whole session.
    await revokeFamily(current.familyId);
    throw sessionExpired();
  }
  return { userId: current.userId, ...(await startSession(current.userId, current.familyId)) };
}

export async function endSession(token: string) {
  const current = await prisma.refreshToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (current) await revokeFamily(current.familyId);
}
