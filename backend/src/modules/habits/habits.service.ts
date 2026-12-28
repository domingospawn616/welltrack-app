import type { z } from 'zod';
import type { Habit } from '../../generated/prisma/client.js';
import { prisma } from '../../shared/db/prisma.js';
import { AppError } from '../../shared/errors/app-error.js';
import type { createHabitSchema, updateHabitSchema } from './habits.schemas.js';

const toHabit = ({ id, name, trackingType, unit, userId }: Habit, hidden = false) => ({
  id,
  name,
  trackingType,
  unit,
  isCustom: userId !== null,
  hidden,
});

/** The built-in habits and the user's own. Deleted ones are left out. */
export async function listHabits(userId: string) {
  const habits = await prisma.habit.findMany({
    where: { isActive: true, OR: [{ userId: null }, { userId }] },
    include: { hiddenBy: { where: { userId } } },
    orderBy: { name: 'asc' },
  });
  return habits.map((habit) => toHabit(habit, habit.hiddenBy.length > 0));
}

/**
 * The habit, if this user may use it: built in, or their own.
 * @throws AppError 404 otherwise, also for other users' habits, so their existence stays private
 */
export async function findVisibleHabit(userId: string, id: string) {
  const habit = await prisma.habit.findFirst({
    where: { id, isActive: true, OR: [{ userId: null }, { userId }] },
  });
  if (!habit) throw new AppError(404, 'Habit not found');
  return habit;
}

async function findOwnHabit(userId: string, id: string) {
  const habit = await findVisibleHabit(userId, id);
  if (!habit.userId) {
    throw new AppError(403, 'Built-in habits cannot be changed, only hidden');
  }
  return habit;
}

export const createHabit = async (userId: string, data: z.infer<typeof createHabitSchema>) =>
  toHabit(await prisma.habit.create({ data: { ...data, userId } }));

export async function updateHabit(
  userId: string,
  id: string,
  data: z.infer<typeof updateHabitSchema>,
) {
  await findOwnHabit(userId, id);
  return toHabit(await prisma.habit.update({ where: { id }, data }));
}

/** A habit with logs is only deactivated, so that the history stays complete. */
export async function deleteHabit(userId: string, id: string) {
  await findOwnHabit(userId, id);
  if (await prisma.habitLog.count({ where: { habitId: id } })) {
    await prisma.habit.update({ where: { id }, data: { isActive: false } });
  } else {
    await prisma.habit.delete({ where: { id } });
  }
}

/** Hiding is per user, and only for built-in habits. Users delete their own instead. */
export async function setHabitHidden(userId: string, id: string, hidden: boolean) {
  const habit = await findVisibleHabit(userId, id);
  if (habit.userId) throw new AppError(400, 'Only built-in habits can be hidden');

  const key = { userId, habitId: id };
  if (hidden) {
    await prisma.hiddenHabit.upsert({
      where: { userId_habitId: key },
      create: key,
      update: {},
    });
  } else {
    await prisma.hiddenHabit.deleteMany({ where: key });
  }
}
