import express, { Router } from 'express';
import { errorHandler, notFoundHandler } from './middlewares/error-handler.js';
import { authRoutes } from './modules/auth/auth.routes.js';

// Builds the Express app without opening a port, so tests can import it.
export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  const api = Router();
  api.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  api.use('/auth', authRoutes());
  app.use('/api', api, notFoundHandler);

  app.use(errorHandler);
  return app;
}
