import type { z } from 'zod';
import type { Symptom } from '../../generated/prisma/client.js';
import { prisma } from '../../shared/db/prisma.js';
import { AppError } from '../../shared/errors/app-error.js';
import type { createSymptomSchema, updateSymptomSchema } from './symptoms.schemas.js';

const toSymptom = ({ id, name, category, userId }: Symptom, hidden = false) => ({
  id,
  name,
  category,
  isCustom: userId !== null,
  hidden,
});

/** The built-in symptoms and the user's own. Deleted ones are left out. */
export async function listSymptoms(userId: string) {
  const symptoms = await prisma.symptom.findMany({
    where: { isActive: true, OR: [{ userId: null }, { userId }] },
    include: { hiddenBy: { where: { userId } } },
    orderBy: { name: 'asc' },
  });
  return symptoms.map((symptom) => toSymptom(symptom, symptom.hiddenBy.length > 0));
}

/**
 * The symptom, if this user may use it: built in, or their own.
 * @throws AppError 404 otherwise, also for other users' symptoms, so their existence stays private
 */
export async function findVisibleSymptom(userId: string, id: string) {
  const symptom = await prisma.symptom.findFirst({
    where: { id, isActive: true, OR: [{ userId: null }, { userId }] },
  });
  if (!symptom) throw new AppError(404, 'Symptom not found');
  return symptom;
}

async function findOwnSymptom(userId: string, id: string) {
  const symptom = await findVisibleSymptom(userId, id);
  if (!symptom.userId) {
    throw new AppError(403, 'Built-in symptoms cannot be changed, only hidden');
  }
  return symptom;
}

export const createSymptom = async (userId: string, data: z.infer<typeof createSymptomSchema>) =>
  toSymptom(await prisma.symptom.create({ data: { ...data, userId } }));

export async function updateSymptom(
  userId: string,
  id: string,
  data: z.infer<typeof updateSymptomSchema>,
) {
  await findOwnSymptom(userId, id);
  return toSymptom(await prisma.symptom.update({ where: { id }, data }));
}

/** A symptom with logs is only deactivated, so that the history stays complete. */
export async function deleteSymptom(userId: string, id: string) {
  await findOwnSymptom(userId, id);
  if (await prisma.symptomLog.count({ where: { symptomId: id } })) {
    await prisma.symptom.update({ where: { id }, data: { isActive: false } });
  } else {
    await prisma.symptom.delete({ where: { id } });
  }
}

/** Hiding is per user, and only for built-in symptoms. Users delete their own instead. */
export async function setSymptomHidden(userId: string, id: string, hidden: boolean) {
  const symptom = await findVisibleSymptom(userId, id);
  if (symptom.userId) throw new AppError(400, 'Only built-in symptoms can be hidden');

  const key = { userId, symptomId: id };
  if (hidden) {
    await prisma.hiddenSymptom.upsert({
      where: { userId_symptomId: key },
      create: key,
      update: {},
    });
  } else {
    await prisma.hiddenSymptom.deleteMany({ where: key });
  }
}
