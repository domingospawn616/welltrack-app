import { Router } from 'express';
import { requireAuth } from '../../middlewares/require-auth.js';
import { dateRangeSchema } from '../../shared/logs/log-schemas.js';
import { idParams } from '../../shared/utils/schemas.js';
import { createMedicationLogSchema, updateMedicationLogSchema } from './medication-logs.schemas.js';
import * as logs from './medication-logs.service.js';

export function medicationLogRoutes() {
  const router = Router();
  router.use(requireAuth);

  router.get('/', async (req, res) => {
    const range = dateRangeSchema.parse(req.query);
    res.json({ medicationLogs: await logs.listMedicationLogs(req.userId, range) });
  });

  router.post('/', async (req, res) => {
    const data = createMedicationLogSchema.parse(req.body);
    res.status(201).json({ medicationLog: await logs.createMedicationLog(req.userId, data) });
  });

  router.patch('/:id', async (req, res) => {
    const { id } = idParams.parse(req.params);
    const data = updateMedicationLogSchema.parse(req.body);
    res.json({ medicationLog: await logs.updateMedicationLog(req.userId, id, data) });
  });

  router.delete('/:id', async (req, res) => {
    await logs.deleteMedicationLog(req.userId, idParams.parse(req.params).id);
    res.status(204).end();
  });

  return router;
}
