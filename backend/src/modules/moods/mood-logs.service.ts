import type { z } from 'zod';
import { prisma } from '../../shared/db/prisma.js';
import { loggedBetween } from '../../shared/logs/date-range.js';
import type { dateRangeSchema } from '../../shared/logs/log-schemas.js';
import { AppError } from '../../shared/errors/app-error.js';
import type { createMoodLogSchema, updateMoodLogSchema } from './mood-logs.schemas.js';

const fields = {
  id: true,
  moodScore: true,
  energyLevel: true,
  stressLevel: true,
  notes: true,
  loggedAt: true,
} as const;

export const listMoodLogs = async (userId: string, range: z.infer<typeof dateRangeSchema>) =>
  prisma.moodLog.findMany({
    where: { userId, loggedAt: await loggedBetween(userId, range) },
    select: fields,
    orderBy: [{ loggedAt: 'desc' }, { id: 'desc' }],
  });

export const createMoodLog = (userId: string, data: z.infer<typeof createMoodLogSchema>) =>
  prisma.moodLog.create({
    data: { ...data, userId, loggedAt: data.loggedAt ?? new Date() },
    select: fields,
  });

async function findOwnLog(userId: string, id: string) {
  if (!(await prisma.moodLog.findFirst({ where: { id, userId }, select: { id: true } }))) {
    throw new AppError(404, 'Log not found');
  }
}

export async function updateMoodLog(
  userId: string,
  id: string,
  data: z.infer<typeof updateMoodLogSchema>,
) {
  await findOwnLog(userId, id);
  return prisma.moodLog.update({ where: { id }, data, select: fields });
}

export async function deleteMoodLog(userId: string, id: string) {
  await findOwnLog(userId, id);
  await prisma.moodLog.delete({ where: { id } });
}
