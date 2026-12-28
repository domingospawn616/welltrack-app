import { prisma } from '../db/prisma.js';
import { nextDay, startOfDay } from '../utils/days.js';

/**
 * A `loggedAt` filter for calendar days in the user's timezone. Both days are included, and either
 * may be left out.
 */
export async function loggedBetween(
  userId: string,
  { startDate, endDate }: { startDate?: string; endDate?: string },
) {
  const { timezone } = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { timezone: true },
  });
  return {
    gte: startDate ? startOfDay(startDate, timezone) : undefined,
    lt: endDate ? startOfDay(nextDay(endDate), timezone) : undefined,
  };
}
