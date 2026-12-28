import type { z } from 'zod';
import { prisma } from '../../shared/db/prisma.js';
import { loggedBetween } from '../../shared/logs/date-range.js';
import type { pageSchema } from '../../shared/logs/log-schemas.js';
import { AppError } from '../../shared/errors/app-error.js';
import type { createSymptomLogSchema, updateSymptomLogSchema } from './symptom-logs.schemas.js';
import { findVisibleSymptom } from './symptoms.service.js';

// The name is included because a deleted symptom is no longer in the symptom list.
const fields = {
  id: true,
  symptomId: true,
  severity: true,
  notes: true,
  loggedAt: true,
  symptom: { select: { name: true } },
} as const;

export async function listSymptomLogs(
  userId: string,
  { limit, offset, ...range }: z.infer<typeof pageSchema>,
) {
  const where = { userId, loggedAt: await loggedBetween(userId, range) };
  const [symptomLogs, total] = await prisma.$transaction([
    prisma.symptomLog.findMany({
      where,
      select: fields,
      // The id breaks ties, so that pages do not overlap.
      orderBy: [{ loggedAt: 'desc' }, { id: 'desc' }],
      take: limit,
      skip: offset,
    }),
    prisma.symptomLog.count({ where }),
  ]);
  return { symptomLogs, total };
}

export async function createSymptomLog(
  userId: string,
  data: z.infer<typeof createSymptomLogSchema>,
) {
  await findVisibleSymptom(userId, data.symptomId);
  return prisma.symptomLog.create({
    data: { ...data, userId, loggedAt: data.loggedAt ?? new Date() },
    select: fields,
  });
}

async function findOwnLog(userId: string, id: string) {
  if (!(await prisma.symptomLog.findFirst({ where: { id, userId }, select: { id: true } }))) {
    throw new AppError(404, 'Log not found');
  }
}

export async function updateSymptomLog(
  userId: string,
  id: string,
  data: z.infer<typeof updateSymptomLogSchema>,
) {
  await findOwnLog(userId, id);
  return prisma.symptomLog.update({ where: { id }, data, select: fields });
}

export async function deleteSymptomLog(userId: string, id: string) {
  await findOwnLog(userId, id);
  await prisma.symptomLog.delete({ where: { id } });
}
