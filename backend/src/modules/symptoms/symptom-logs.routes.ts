import { Router } from 'express';
import { requireAuth } from '../../middlewares/require-auth.js';
import { pageSchema } from '../../shared/logs/log-schemas.js';
import { idParams } from '../../shared/utils/schemas.js';
import { createSymptomLogSchema, updateSymptomLogSchema } from './symptom-logs.schemas.js';
import * as logs from './symptom-logs.service.js';

export function symptomLogRoutes() {
  const router = Router();
  router.use(requireAuth);

  router.get('/', async (req, res) => {
    res.json(await logs.listSymptomLogs(req.userId, pageSchema.parse(req.query)));
  });

  router.post('/', async (req, res) => {
    const data = createSymptomLogSchema.parse(req.body);
    res.status(201).json({ symptomLog: await logs.createSymptomLog(req.userId, data) });
  });

  router.patch('/:id', async (req, res) => {
    const { id } = idParams.parse(req.params);
    const data = updateSymptomLogSchema.parse(req.body);
    res.json({ symptomLog: await logs.updateSymptomLog(req.userId, id, data) });
  });

  router.delete('/:id', async (req, res) => {
    await logs.deleteSymptomLog(req.userId, idParams.parse(req.params).id);
    res.status(204).end();
  });

  return router;
}
