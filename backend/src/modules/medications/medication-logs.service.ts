import type { z } from 'zod';
import { prisma } from '../../shared/db/prisma.js';
import { loggedBetween } from '../../shared/logs/date-range.js';
import type { dateRangeSchema } from '../../shared/logs/log-schemas.js';
import { AppError } from '../../shared/errors/app-error.js';
import type {
  createMedicationLogSchema,
  updateMedicationLogSchema,
} from './medication-logs.schemas.js';
import { findOwnMedication } from './medications.service.js';

// The name is included because a deleted medication is no longer in the medication list.
const fields = {
  id: true,
  medicationId: true,
  taken: true,
  takenAt: true,
  notes: true,
  loggedAt: true,
  medication: { select: { name: true } },
} as const;

export const listMedicationLogs = async (userId: string, range: z.infer<typeof dateRangeSchema>) =>
  prisma.medicationLog.findMany({
    where: { userId, loggedAt: await loggedBetween(userId, range) },
    select: fields,
    orderBy: [{ loggedAt: 'desc' }, { id: 'desc' }],
  });

export async function createMedicationLog(
  userId: string,
  data: z.infer<typeof createMedicationLogSchema>,
) {
  await findOwnMedication(userId, data.medicationId);
  return prisma.medicationLog.create({
    data: { ...data, userId, loggedAt: data.loggedAt ?? new Date() },
    select: fields,
  });
}

async function findOwnLog(userId: string, id: string) {
  if (!(await prisma.medicationLog.findFirst({ where: { id, userId }, select: { id: true } }))) {
    throw new AppError(404, 'Log not found');
  }
}

export async function updateMedicationLog(
  userId: string,
  id: string,
  data: z.infer<typeof updateMedicationLogSchema>,
) {
  await findOwnLog(userId, id);
  return prisma.medicationLog.update({ where: { id }, data, select: fields });
}

export async function deleteMedicationLog(userId: string, id: string) {
  await findOwnLog(userId, id);
  await prisma.medicationLog.delete({ where: { id } });
}
