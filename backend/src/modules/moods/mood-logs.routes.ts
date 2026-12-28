import { Router } from 'express';
import { requireAuth } from '../../middlewares/require-auth.js';
import { dateRangeSchema } from '../../shared/logs/log-schemas.js';
import { idParams } from '../../shared/utils/schemas.js';
import { createMoodLogSchema, updateMoodLogSchema } from './mood-logs.schemas.js';
import * as logs from './mood-logs.service.js';

export function moodLogRoutes() {
  const router = Router();
  router.use(requireAuth);

  router.get('/', async (req, res) => {
    const range = dateRangeSchema.parse(req.query);
    res.json({ moodLogs: await logs.listMoodLogs(req.userId, range) });
  });

  router.post('/', async (req, res) => {
    const data = createMoodLogSchema.parse(req.body);
    res.status(201).json({ moodLog: await logs.createMoodLog(req.userId, data) });
  });

  router.patch('/:id', async (req, res) => {
    const { id } = idParams.parse(req.params);
    const data = updateMoodLogSchema.parse(req.body);
    res.json({ moodLog: await logs.updateMoodLog(req.userId, id, data) });
  });

  router.delete('/:id', async (req, res) => {
    await logs.deleteMoodLog(req.userId, idParams.parse(req.params).id);
    res.status(204).end();
  });

  return router;
}
