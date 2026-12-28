import { z } from 'zod';
import { nameSchema, patchSchema } from '../../shared/utils/schemas.js';

// Free text, because prescriptions vary too much for fixed options.
const detail = z.string().trim().min(1).max(80);

export const createMedicationSchema = z.object({
  name: nameSchema,
  dosage: detail.optional(),
  frequency: detail.optional(),
});

export const updateMedicationSchema = patchSchema({
  name: nameSchema,
  dosage: detail.nullable(),
  frequency: detail.nullable(),
});
