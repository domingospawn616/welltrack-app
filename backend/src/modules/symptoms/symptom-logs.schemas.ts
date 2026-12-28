import { z } from 'zod';
import { loggedAt, notes } from '../../shared/logs/log-schemas.js';
import { patchSchema } from '../../shared/utils/schemas.js';

const severity = z.number().int().min(1).max(10);

export const createSymptomLogSchema = z.object({
  symptomId: z.uuid(),
  severity,
  notes: notes.optional(),
  loggedAt: loggedAt.optional(),
});

export const updateSymptomLogSchema = patchSchema({ severity, notes: notes.nullable(), loggedAt });
