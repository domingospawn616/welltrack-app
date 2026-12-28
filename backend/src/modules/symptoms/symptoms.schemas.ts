import { z } from 'zod';
import { nameSchema, patchSchema } from '../../shared/utils/schemas.js';

const category = z.string().trim().min(1).max(40);

export const createSymptomSchema = z.object({
  name: nameSchema,
  category: category.default('other'),
});

export const updateSymptomSchema = patchSchema({ name: nameSchema, category });
