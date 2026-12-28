const dayFormat = (timeZone: string) =>
  new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

/** The wall-clock time in a timezone, written as if it were UTC. */
function wallClock(instant: number, timeZone: string) {
  const parts = Object.fromEntries(
    dayFormat(timeZone)
      .formatToParts(instant)
      .map((part) => [part.type, Number(part.value)]),
  );
  return Date.UTC(parts.year!, parts.month! - 1, parts.day, parts.hour, parts.minute, parts.second);
}

const DAY = 86_400_000;

/**
 * The first moment of a calendar day in a timezone.
 * @param day - A date such as "2026-03-29"
 * @param timeZone - An IANA name such as "Europe/Lisbon"
 */
export function startOfDay(day: string, timeZone: string) {
  const midnight = Date.parse(`${day}T00:00:00Z`);
  // The UTC offset can change around midnight (daylight saving), so try the offsets from the day
  // before and the day after. Where clocks skip midnight, the day starts at the later candidate.
  const candidates = [-DAY, DAY]
    .map((shift) => midnight + shift)
    .map((near) => midnight - (wallClock(near, timeZone) - near))
    .sort((a, b) => a - b);
  const start = candidates.find((time) => wallClock(time, timeZone) >= midnight);
  return new Date(start ?? candidates[1]!);
}

export const nextDay = (day: string) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + DAY).toISOString().slice(0, 10);
