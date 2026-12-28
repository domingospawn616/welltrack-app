import { z } from 'zod';

export const notes = z.string().trim().max(2000);

/** When the thing happened, with a timezone offset. */
export const loggedAt = z.iso.datetime({ offset: true }).pipe(z.coerce.date());

export const dateRangeShape = { startDate: z.iso.date(), endDate: z.iso.date() };

export const dateRangeSchema = z.object(dateRangeShape).partial();

export const pageSchema = dateRangeSchema.extend({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});
