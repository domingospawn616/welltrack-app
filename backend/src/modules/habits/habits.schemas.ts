import { z } from 'zod';
import { nameSchema, patchSchema } from '../../shared/utils/schemas.js';

const unit = z.string().trim().min(1).max(20);

export const createHabitSchema = z.object({
  name: nameSchema,
  trackingType: z.enum(['boolean', 'numeric', 'duration']),
  unit: unit.optional(),
});

// The tracking type cannot change: existing logs would no longer match it.
export const updateHabitSchema = patchSchema({ name: nameSchema, unit: unit.nullable() });
