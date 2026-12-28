import type { z } from 'zod';
import { prisma } from '../../shared/db/prisma.js';
import { AppError } from '../../shared/errors/app-error.js';
import type { createMedicationSchema, updateMedicationSchema } from './medications.schemas.js';

const fields = { id: true, name: true, dosage: true, frequency: true, createdAt: true } as const;

export const listMedications = (userId: string) =>
  prisma.medication.findMany({
    where: { userId, isActive: true },
    select: fields,
    orderBy: { name: 'asc' },
  });

/**
 * The user's own medication, unless it was deleted.
 * @throws AppError 404 otherwise, also for other users' medications
 */
export async function findOwnMedication(userId: string, id: string) {
  const medication = await prisma.medication.findFirst({ where: { id, userId, isActive: true } });
  if (!medication) throw new AppError(404, 'Medication not found');
  return medication;
}

export const createMedication = (userId: string, data: z.infer<typeof createMedicationSchema>) =>
  prisma.medication.create({ data: { ...data, userId }, select: fields });

export async function updateMedication(
  userId: string,
  id: string,
  data: z.infer<typeof updateMedicationSchema>,
) {
  await findOwnMedication(userId, id);
  return prisma.medication.update({ where: { id }, data, select: fields });
}

/** A medication with logs is only deactivated, so that the history stays complete. */
export async function deleteMedication(userId: string, id: string) {
  await findOwnMedication(userId, id);
  if (await prisma.medicationLog.count({ where: { medicationId: id } })) {
    await prisma.medication.update({ where: { id }, data: { isActive: false } });
  } else {
    await prisma.medication.delete({ where: { id } });
  }
}
