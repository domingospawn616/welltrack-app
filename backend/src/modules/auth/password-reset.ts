import { env } from '../../config/env.js';
import { prisma } from '../../shared/db/prisma.js';
import { sendEmail } from '../../shared/email/send-email.js';
import { AppError } from '../../shared/errors/app-error.js';
import { hashPassword } from './password.js';
import { hashToken, randomToken } from './tokens.js';

const RESET_TOKEN_MINUTES = 60;

/** Emails a reset link. Does nothing if no account has this email. */
export async function requestPasswordReset(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return;

  const token = randomToken();
  await prisma.$transaction([
    // Only the newest link works.
    prisma.passwordResetToken.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: new Date() },
    }),
    prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + RESET_TOKEN_MINUTES * 60_000),
      },
    }),
  ]);

  // The token is after "#", so the browser never sends it to a web server or its logs.
  const link = new URL(`/reset-password#token=${token}`, env.APP_URL).href;
  await sendEmail({
    to: user.email,
    subject: 'Reset your WellTrack password',
    text: `Open this link to choose a new password:\n\n${link}\n\nThe link works once, for ${RESET_TOKEN_MINUTES} minutes. If you did not ask for it, you can ignore this email.`,
  });
}

/**
 * Sets a new password and logs the user out everywhere.
 * @throws AppError 400 if the token is unknown, used or expired
 */
export async function resetPassword(token: string, password: string) {
  const passwordHash = await hashPassword(password);
  await prisma.$transaction(async (tx) => {
    // Claim and check in one statement, so two requests cannot both use the same link.
    const [claimed] = await tx.passwordResetToken.updateManyAndReturn({
      where: { tokenHash: hashToken(token), usedAt: null, expiresAt: { gt: new Date() } },
      data: { usedAt: new Date() },
    });
    if (!claimed) throw new AppError(400, 'This reset link is invalid or has expired');

    await tx.user.update({ where: { id: claimed.userId }, data: { passwordHash } });
    await tx.refreshToken.updateMany({
      where: { userId: claimed.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  });
}
