const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIMESTAMP_PATTERN =
  /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;
const OFFSET_PATTERN = /^([+-])(0\d|1[0-4]):([0-5]\d)$/;
const DAY_MS = 24 * 60 * 60 * 1000;

export function isCalendarDate(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const match = DATE_PATTERN.exec(value);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function isTimestamp(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const match = TIMESTAMP_PATTERN.exec(value);
  if (!match) return false;
  return isCalendarDate(match[1]) && !Number.isNaN(Date.parse(value));
}

export function isUtcOffset(value: unknown): value is string {
  return typeof value === 'string' && OFFSET_PATTERN.test(value);
}

export function offsetToMs(offset: string): number {
  const [, sign, hours, minutes] = OFFSET_PATTERN.exec(offset)!;
  const ms = (Number(hours) * 60 + Number(minutes)) * 60 * 1000;
  return sign === '-' ? -ms : ms;
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);
}

export function weekdayOf(date: string): number {
  return new Date(date).getUTCDay();
}

export function formatDay(date: string): string {
  return new Date(date).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}
