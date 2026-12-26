import { Router } from 'express';
import { toPublicUser } from '../users/users.mapper.js';
import { loginSchema, registerSchema } from './auth.schemas.js';
import * as auth from './auth.service.js';

export function authRoutes() {
  const router = Router();

  router.post('/register', async (req, res) => {
    const user = await auth.register(registerSchema.parse(req.body));
    res.status(201).json({ user: toPublicUser(user) });
  });

  router.post('/login', async (req, res) => {
    const user = await auth.login(loginSchema.parse(req.body));
    res.json({ user: toPublicUser(user) });
  });

  return router;
}
