import { Router } from 'express';
import { requireAuth } from '../../middlewares/require-auth.js';
import { idParams } from '../../shared/utils/schemas.js';
import { createHabitSchema, updateHabitSchema } from './habits.schemas.js';
import * as habits from './habits.service.js';

export function habitRoutes() {
  const router = Router();
  router.use(requireAuth);

  router.get('/', async (req, res) => {
    res.json({ habits: await habits.listHabits(req.userId) });
  });

  router.post('/', async (req, res) => {
    const data = createHabitSchema.parse(req.body);
    res.status(201).json({ habit: await habits.createHabit(req.userId, data) });
  });

  router.patch('/:id', async (req, res) => {
    const { id } = idParams.parse(req.params);
    const data = updateHabitSchema.parse(req.body);
    res.json({ habit: await habits.updateHabit(req.userId, id, data) });
  });

  router.delete('/:id', async (req, res) => {
    await habits.deleteHabit(req.userId, idParams.parse(req.params).id);
    res.status(204).end();
  });

  router.post('/:id/hide', async (req, res) => {
    await habits.setHabitHidden(req.userId, idParams.parse(req.params).id, true);
    res.status(204).end();
  });

  router.delete('/:id/hide', async (req, res) => {
    await habits.setHabitHidden(req.userId, idParams.parse(req.params).id, false);
    res.status(204).end();
  });

  return router;
}
