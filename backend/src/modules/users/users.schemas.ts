import { z } from 'zod';
import { timezoneSchema } from '../../shared/utils/timezone.js';
import { loginSchema, registerSchema } from '../auth/auth.schemas.js';

// Strict, so that sending a field that cannot be changed here (such as email) is an error
// instead of being silently ignored.
export const updateProfileSchema = z
  .strictObject({
    displayName: registerSchema.shape.displayName.optional(),
    timezone: timezoneSchema.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, 'Send displayName or timezone');

export const deleteAccountSchema = z.object({ password: loginSchema.shape.password });
