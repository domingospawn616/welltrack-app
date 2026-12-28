import { z } from 'zod';

/** For routes with an `:id` in the path. */
export const idParams = z.object({ id: z.uuid() });

export const nameSchema = z.string().trim().min(1).max(80);

/** A PATCH body: unknown fields are errors, and at least one field is needed. */
export const patchSchema = <T extends z.ZodRawShape>(shape: T) =>
  z
    .strictObject(shape)
    .partial()
    .refine((value) => Object.keys(value).length > 0, 'Send at least one field to change');
