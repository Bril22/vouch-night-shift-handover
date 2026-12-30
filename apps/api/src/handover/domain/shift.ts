import { addDays, daysBetween, offsetToMs } from '../../common/calendar.js';

export const SHIFT_END_HOUR = 7;
const SHIFT_END_MS = SHIFT_END_HOUR * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function localTime(timestamp: string, offset: string) {
  const local = Date.parse(timestamp) + offsetToMs(offset);
  return {
    date: new Date(local).toISOString().slice(0, 10),
    msOfDay: ((local % DAY_MS) + DAY_MS) % DAY_MS,
  };
}

export function morningOf(timestamp: string, offset: string): string {
  const { date, msOfDay } = localTime(timestamp, offset);
  return msOfDay <= SHIFT_END_MS ? date : addDays(date, 1);
}

export function isAfterMidnight(timestamp: string, offset: string): boolean {
  return localTime(timestamp, offset).msOfDay <= SHIFT_END_MS;
}

export function shiftEnd(morning: string, offset: string): number {
  return Date.parse(morning) + SHIFT_END_MS - offsetToMs(offset);
}

export function missingMornings(present: string[], until: string): string[] {
  if (present.length === 0) return [];
  const known = new Set(present);
  const first = [...known].sort()[0];
  const all = Array.from({ length: daysBetween(first, until) + 1 }, (_, i) => addDays(first, i));
  return all.filter((morning) => !known.has(morning));
}
