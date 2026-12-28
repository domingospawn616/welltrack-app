import { Router } from 'express';
import { requireAuth } from '../../middlewares/require-auth.js';
import { dateRangeSchema } from '../../shared/logs/log-schemas.js';
import { idParams } from '../../shared/utils/schemas.js';
import { createHabitLogSchema, updateHabitLogSchema } from './habit-logs.schemas.js';
import * as logs from './habit-logs.service.js';

export function habitLogRoutes() {
  const router = Router();
  router.use(requireAuth);

  router.get('/', async (req, res) => {
    const range = dateRangeSchema.parse(req.query);
    res.json({ habitLogs: await logs.listHabitLogs(req.userId, range) });
  });

  router.post('/', async (req, res) => {
    const data = createHabitLogSchema.parse(req.body);
    res.status(201).json({ habitLog: await logs.createHabitLog(req.userId, data) });
  });

  router.patch('/:id', async (req, res) => {
    const { id } = idParams.parse(req.params);
    const data = updateHabitLogSchema.parse(req.body);
    res.json({ habitLog: await logs.updateHabitLog(req.userId, id, data) });
  });

  router.delete('/:id', async (req, res) => {
    await logs.deleteHabitLog(req.userId, idParams.parse(req.params).id);
    res.status(204).end();
  });

  return router;
}
