import { describe, expect, it } from 'vitest';
import { nextDay, startOfDay } from './days.js';

describe('startOfDay', () => {
  it.each([
    ['UTC', '2026-12-28', '2026-12-28T00:00:00.000Z'],
    ['Europe/Lisbon', '2026-07-01', '2026-06-30T23:00:00.000Z'],
    ['Asia/Kolkata', '2026-12-28', '2026-12-27T18:30:00.000Z'],
    // Daylight saving starts and ends later that night.
    ['Europe/Lisbon', '2026-03-29', '2026-03-29T00:00:00.000Z'],
    ['Europe/Lisbon', '2026-10-25', '2026-10-24T23:00:00.000Z'],
    // In Santiago the clocks jump from 00:00 to 01:00.
    ['America/Santiago', '2026-09-06', '2026-09-06T04:00:00.000Z'],
  ])('%s %s', (zone, day, expected) => {
    expect(startOfDay(day, zone).toISOString()).toBe(expected);
  });

  it('moves to the next day across months and years', () => {
    expect(nextDay('2026-12-31')).toBe('2027-01-01');
  });
});
