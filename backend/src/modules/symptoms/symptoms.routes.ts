import { Router } from 'express';
import { requireAuth } from '../../middlewares/require-auth.js';
import { idParams } from '../../shared/utils/schemas.js';
import { createSymptomSchema, updateSymptomSchema } from './symptoms.schemas.js';
import * as symptoms from './symptoms.service.js';

export function symptomRoutes() {
  const router = Router();
  router.use(requireAuth);

  router.get('/', async (req, res) => {
    res.json({ symptoms: await symptoms.listSymptoms(req.userId) });
  });

  router.post('/', async (req, res) => {
    const data = createSymptomSchema.parse(req.body);
    res.status(201).json({ symptom: await symptoms.createSymptom(req.userId, data) });
  });

  router.patch('/:id', async (req, res) => {
    const { id } = idParams.parse(req.params);
    const data = updateSymptomSchema.parse(req.body);
    res.json({ symptom: await symptoms.updateSymptom(req.userId, id, data) });
  });

  router.delete('/:id', async (req, res) => {
    await symptoms.deleteSymptom(req.userId, idParams.parse(req.params).id);
    res.status(204).end();
  });

  router.post('/:id/hide', async (req, res) => {
    await symptoms.setSymptomHidden(req.userId, idParams.parse(req.params).id, true);
    res.status(204).end();
  });

  router.delete('/:id/hide', async (req, res) => {
    await symptoms.setSymptomHidden(req.userId, idParams.parse(req.params).id, false);
    res.status(204).end();
  });

  return router;
}
