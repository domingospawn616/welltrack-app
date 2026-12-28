import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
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

const builtWebDir = fileURLToPath(new URL('../../frontend/dist', import.meta.url));

// Builds the Express app without opening a port, so tests can import it.
export function createApp({
  authRateLimit = 20,
  // In production one server delivers both the API and the built web app. In development, Vite
  // serves the web app.
  webDir = env.NODE_ENV === 'production' ? builtWebDir : undefined,
}: { authRateLimit?: number; webDir?: string } = {}) {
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

  if (webDir) {
    app.use(express.static(webDir));
    // A missing script or style must be a 404, not the HTML page.
    app.use('/assets', notFoundHandler);
    // Every other address is a page of the web app, which does its own routing.
    app.get('/{*path}', (_req, res) => res.sendFile(join(webDir, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
