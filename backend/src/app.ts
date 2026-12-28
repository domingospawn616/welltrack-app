import cookieParser from 'cookie-parser';
import express, { Router } from 'express';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middlewares/error-handler.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { habitLogRoutes } from './modules/habits/habit-logs.routes.js';
import { habitRoutes } from './modules/habits/habits.routes.js';
import { medicationLogRoutes } from './modules/medications/medication-logs.routes.js';
import { medicationRoutes } from './modules/medications/medications.routes.js';
import { moodLogRoutes } from './modules/moods/mood-logs.routes.js';
import { symptomLogRoutes } from './modules/symptoms/symptom-logs.routes.js';
import { symptomRoutes } from './modules/symptoms/symptoms.routes.js';
import { usersRoutes } from './modules/users/users.routes.js';

// Builds the Express app without opening a port, so tests can import it.
export function createApp({ authRateLimit = 20 } = {}) {
  const app = express();
  app.disable('x-powered-by');
  // Behind the host's proxy, this makes req.ip the visitor's address, which rate limiting needs.
  if (env.NODE_ENV === 'production') app.set('trust proxy', 1);
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  const api = Router();
  api.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  api.use('/auth', authRoutes({ rateLimit: authRateLimit }));
  api.use('/users', usersRoutes({ rateLimit: authRateLimit }));
  api.use('/symptoms', symptomRoutes());
  api.use('/habits', habitRoutes());
  api.use('/medications', medicationRoutes());
  api.use('/symptom-logs', symptomLogRoutes());
  api.use('/mood-logs', moodLogRoutes());
  api.use('/medication-logs', medicationLogRoutes());
  api.use('/habit-logs', habitLogRoutes());
  app.use('/api', api, notFoundHandler);

  app.use(errorHandler);
  return app;
}
