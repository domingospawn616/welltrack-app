import { Router } from 'express';
import { authRateLimit } from '../../middlewares/rate-limit.js';
import { requireAuth } from '../../middlewares/require-auth.js';
import { clearRefreshCookie } from '../auth/cookie.js';
import { toPublicUser } from './users.mapper.js';
import { deleteAccountSchema, updateProfileSchema } from './users.schemas.js';
import * as users from './users.service.js';

export function usersRoutes({ rateLimit }: { rateLimit: number }) {
  const router = Router();
  router.use(requireAuth);

  router.get('/me', async (req, res) => {
    res.json({ user: toPublicUser(await users.getUser(req.userId)) });
  });

  router.patch('/me', async (req, res) => {
    const data = updateProfileSchema.parse(req.body);
    res.json({ user: toPublicUser(await users.updateProfile(req.userId, data)) });
  });

  // Limited because it checks a password, so it could be used to guess one.
  router.delete('/me', authRateLimit(rateLimit), async (req, res) => {
    const { password } = deleteAccountSchema.parse(req.body);
    await users.deleteAccount(req.userId, password);
    clearRefreshCookie(res);
    res.status(204).end();
  });

  return router;
}
