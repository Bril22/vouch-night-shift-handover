import type { HotelEvent } from './types';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const SHIFT_END_MS = 7 * HOUR_MS;

function offsetMs(offset: string): number {
  const [hours, minutes] = offset.slice(1).split(':').map(Number);
  return (offset.startsWith('-') ? -1 : 1) * (hours + minutes / 60) * HOUR_MS;
}

export function listMornings(events: HotelEvent[], offset: string): string[] {
  if (events.length === 0) return [];
  const days = events.map(({ timestamp }) => {
    const sinceShiftEnd = Date.parse(timestamp) + offsetMs(offset) - SHIFT_END_MS;
    return Math.ceil(sinceShiftEnd / DAY_MS);
  });
  const last = Math.max(...days);
  const count = last - Math.min(...days) + 1;
  return Array.from({ length: count }, (_, index) =>
    new Date((last - index) * DAY_MS).toISOString().slice(0, 10),
  );
}

export function formatMorning(date: string): string {
  return new Date(date).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
