import { z } from 'zod';
import { loggedAt, notes } from '../../shared/logs/log-schemas.js';
import { patchSchema } from '../../shared/utils/schemas.js';

export const createMedicationLogSchema = z.object({
  medicationId: z.uuid(),
  taken: z.boolean(),
  takenAt: loggedAt.optional(),
  notes: notes.optional(),
  loggedAt: loggedAt.optional(),
});

export const updateMedicationLogSchema = patchSchema({
  taken: z.boolean(),
  takenAt: loggedAt.nullable(),
  notes: notes.nullable(),
  loggedAt,
});
