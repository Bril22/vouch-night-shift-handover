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

export function formatLocalTime(timestamp: string, offset: string): string {
  const local = new Date(Date.parse(timestamp) + offsetToMs(offset)).toISOString();
  return local.slice(0, 16).replace('T', ' ');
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

export interface NightGap {
  from: string;
  to: string;
}

export function missingNights(present: string[], until: string): NightGap[] {
  const known = [...new Set(present)].sort();
  if (known.length === 0) return [];
  return known.flatMap((morning, index) => {
    const next = known[index + 1] ?? addDays(until, 1);
    if (daysBetween(morning, next) <= 1) return [];
    return [{ from: addDays(morning, 1), to: addDays(next, -1) }];
  });
}
