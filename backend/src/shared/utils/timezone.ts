import { z } from 'zod';

function isTimezone(value: string) {
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** An IANA timezone name such as "Europe/Lisbon". */
export const timezoneSchema = z.string().max(64).refine(isTimezone, 'Unknown timezone');
