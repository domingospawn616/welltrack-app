import { z } from 'zod';
import { loggedAt, notes } from '../../shared/logs/log-schemas.js';
import { patchSchema } from '../../shared/utils/schemas.js';

// Exactly one of these is used, depending on the habit's tracking type. The service checks which.
const values = {
  valueBoolean: z.boolean().optional(),
  valueNumeric: z.number().min(0).max(100_000).optional(),
  valueDuration: z.number().int().min(0).max(1440).optional(), // minutes in one day
};

export const createHabitLogSchema = z.object({
  habitId: z.uuid(),
  ...values,
  notes: notes.optional(),
  loggedAt: loggedAt.optional(),
});

export const updateHabitLogSchema = patchSchema({ ...values, notes: notes.nullable(), loggedAt });
