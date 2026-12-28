import type { z } from 'zod';
import type { TrackingType } from '../../generated/prisma/client.js';
import { prisma } from '../../shared/db/prisma.js';
import { loggedBetween } from '../../shared/logs/date-range.js';
import type { dateRangeSchema } from '../../shared/logs/log-schemas.js';
import { AppError } from '../../shared/errors/app-error.js';
import type { createHabitLogSchema, updateHabitLogSchema } from './habit-logs.schemas.js';
import { findVisibleHabit } from './habits.service.js';

const fields = {
  id: true,
  habitId: true,
  valueBoolean: true,
  valueNumeric: true,
  valueDuration: true,
  notes: true,
  loggedAt: true,
  habit: { select: { name: true, trackingType: true, unit: true } },
} as const;

const valueField = {
  boolean: 'valueBoolean',
  numeric: 'valueNumeric',
  duration: 'valueDuration',
} as const satisfies Record<TrackingType, string>;

/** @throws AppError 400 if a value field other than the one for this tracking type was sent */
function checkValueFields(type: TrackingType, data: object) {
  const expected = valueField[type];
  const wrong = Object.values(valueField).some((field) => field !== expected && field in data);
  if (wrong) throw new AppError(400, `This habit only accepts ${expected}`);
}

export const listHabitLogs = async (userId: string, range: z.infer<typeof dateRangeSchema>) =>
  prisma.habitLog.findMany({
    where: { userId, loggedAt: await loggedBetween(userId, range) },
    select: fields,
    orderBy: [{ loggedAt: 'desc' }, { id: 'desc' }],
  });

export async function createHabitLog(userId: string, data: z.infer<typeof createHabitLogSchema>) {
  const { trackingType } = await findVisibleHabit(userId, data.habitId);
  checkValueFields(trackingType, data);
  if (data[valueField[trackingType]] === undefined) {
    throw new AppError(400, `This habit needs ${valueField[trackingType]}`);
  }
  return prisma.habitLog.create({
    data: { ...data, userId, loggedAt: data.loggedAt ?? new Date() },
    select: fields,
  });
}

async function findOwnLog(userId: string, id: string) {
  const log = await prisma.habitLog.findFirst({
    where: { id, userId },
    select: { habit: { select: { trackingType: true } } },
  });
  if (!log) throw new AppError(404, 'Log not found');
  return log;
}

export async function updateHabitLog(
  userId: string,
  id: string,
  data: z.infer<typeof updateHabitLogSchema>,
) {
  const { habit } = await findOwnLog(userId, id);
  checkValueFields(habit.trackingType, data);
  return prisma.habitLog.update({ where: { id }, data, select: fields });
}

export async function deleteHabitLog(userId: string, id: string) {
  await findOwnLog(userId, id);
  await prisma.habitLog.delete({ where: { id } });
}
