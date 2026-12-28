import { z } from 'zod';
import { loggedAt, notes } from '../../shared/logs/log-schemas.js';
import { patchSchema } from '../../shared/utils/schemas.js';

const score = z.number().int().min(1).max(5);

export const createMoodLogSchema = z.object({
  moodScore: score,
  energyLevel: score.optional(),
  stressLevel: score.optional(),
  notes: notes.optional(),
  loggedAt: loggedAt.optional(),
});

export const updateMoodLogSchema = patchSchema({
  moodScore: score,
  energyLevel: score.nullable(),
  stressLevel: score.nullable(),
  notes: notes.nullable(),
  loggedAt,
});
