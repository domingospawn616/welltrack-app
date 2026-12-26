import { type Response, Router } from 'express';
import { authRateLimit } from '../../middlewares/rate-limit.js';
import type { User } from '../../generated/prisma/client.js';
import { AppError } from '../../shared/errors/app-error.js';
import { toPublicUser } from '../users/users.mapper.js';
import { loginSchema, registerSchema } from './auth.schemas.js';
import * as auth from './auth.service.js';
import { clearRefreshCookie, readRefreshCookie, setRefreshCookie } from './cookie.js';
import { endSession, rotateSession, startSession } from './sessions.js';

export function authRoutes({ rateLimit }: { rateLimit: number }) {
  const router = Router();
  const limited = authRateLimit(rateLimit);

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

  return router;
}
