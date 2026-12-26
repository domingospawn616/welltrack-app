import { type Response, Router } from 'express';
import { authRateLimit } from '../../middlewares/rate-limit.js';
import type { User } from '../../generated/prisma/client.js';
import { AppError } from '../../shared/errors/app-error.js';
import { toPublicUser } from '../users/users.mapper.js';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from './auth.schemas.js';
import * as auth from './auth.service.js';
import { clearRefreshCookie, readRefreshCookie, setRefreshCookie } from './cookie.js';
import { requestPasswordReset, resetPassword } from './password-reset.js';
import { endSession, rotateSession, startSession } from './sessions.js';

export function authRoutes({ rateLimit }: { rateLimit: number }) {
  const router = Router();
  const limited = authRateLimit(rateLimit);
  // Counted separately, so failed logins never stop someone from resetting their password.
  const resetLimited = authRateLimit(rateLimit);

  // The refresh token goes in a cookie; the short-lived access token goes in the body.
  async function sendSession(res: Response, user: User, status: number) {
    const { accessToken, refreshToken } = await startSession(user.id);
    setRefreshCookie(res, refreshToken);
    res.status(status).json({ user: toPublicUser(user), accessToken });
  }

  router.post('/register', limited, async (req, res) => {
    await sendSession(res, await auth.register(registerSchema.parse(req.body)), 201);
  });

  router.post('/login', limited, async (req, res) => {
    await sendSession(res, await auth.login(loginSchema.parse(req.body)), 200);
  });

  router.post('/refresh', async (req, res) => {
    const token = readRefreshCookie(req);
    if (!token) throw new AppError(401, 'Please log in again');
    const { accessToken, refreshToken } = await rotateSession(token);
    setRefreshCookie(res, refreshToken);
    res.json({ accessToken });
  });

  router.post('/logout', async (req, res) => {
    const token = readRefreshCookie(req);
    if (token) await endSession(token);
    clearRefreshCookie(res);
    res.status(204).end();
  });

  router.post('/forgot-password', resetLimited, (req, res) => {
    const { email } = forgotPasswordSchema.parse(req.body);
    res.status(202).json({ message: 'If an account exists, we have sent a reset link.' });
    // Runs after the answer, so response time does not reveal whether the account exists.
    void requestPasswordReset(email).catch((error: unknown) => {
      console.error(error instanceof Error ? error.stack : 'Unknown error');
    });
  });

  router.post('/reset-password', resetLimited, async (req, res) => {
    const { token, password } = resetPasswordSchema.parse(req.body);
    await resetPassword(token, password);
    res.status(204).end();
  });

  return router;
}
