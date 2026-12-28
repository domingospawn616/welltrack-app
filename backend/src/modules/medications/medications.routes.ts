import { Router } from 'express';
import { requireAuth } from '../../middlewares/require-auth.js';
import { idParams } from '../../shared/utils/schemas.js';
import { createMedicationSchema, updateMedicationSchema } from './medications.schemas.js';
import * as medications from './medications.service.js';

export function medicationRoutes() {
  const router = Router();
  router.use(requireAuth);

  router.get('/', async (req, res) => {
    res.json({ medications: await medications.listMedications(req.userId) });
  });

  router.post('/', async (req, res) => {
    const data = createMedicationSchema.parse(req.body);
    res.status(201).json({ medication: await medications.createMedication(req.userId, data) });
  });

  router.patch('/:id', async (req, res) => {
    const { id } = idParams.parse(req.params);
    const data = updateMedicationSchema.parse(req.body);
    res.json({ medication: await medications.updateMedication(req.userId, id, data) });
  });

  router.delete('/:id', async (req, res) => {
    await medications.deleteMedication(req.userId, idParams.parse(req.params).id);
    res.status(204).end();
  });

  return router;
}
