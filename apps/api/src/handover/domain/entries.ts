import type { HandoverRequestDto, HotelEventDto } from '../dto/handover-request.dto.js';
import type { Entry, OmittedEntry } from './entry.js';
import { parseProse } from './prose.js';
import { morningOf } from './shift.js';
import { compareEntries } from './track.js';

export interface CollectedEntries {
  entries: Entry[];
  omitted: OmittedEntry[];
  warnings: string[];
}

export class ConflictingEventError extends Error {
  constructor(readonly eventId: string) {
    super(`Event ID "${eventId}" is used for two different events.`);
    this.name = 'ConflictingEventError';
  }
}

export function toEntry(event: HotelEventDto, offset: string): Entry {
  return {
    id: event.id,
    kind: 'event',
    text: event.description,
    heading: null,
    morning: morningOf(event.timestamp, offset),
    timestamp: event.timestamp,
    type: event.type,
    room: event.room?.trim() || null,
    guest: event.guest?.trim() || null,
    status: event.status,
    isDated: true,
  };
}

function removeDuplicates(entries: Entry[]): { unique: Entry[]; repeated: Entry[] } {
  const known = new Map<string, Entry>();
  const repeated: Entry[] = [];
  for (const entry of entries) {
    const existing = known.get(entry.id);
    if (existing && JSON.stringify(existing) !== JSON.stringify(entry)) {
      throw new ConflictingEventError(entry.id);
    }
    if (existing) repeated.push(entry);
    known.set(entry.id, entry);
  }
  return { unique: [...known.values()], repeated };
}

export function collectEntries(request: HandoverRequestDto): CollectedEntries {
  const { events, hotel, proseText, morningDate } = request;
  const prose = parseProse(proseText, morningDate);
  const { unique, repeated } = removeDuplicates([
    ...events.map((event) => toEntry(event, hotel.timezone)),
    ...prose.entries,
  ]);
  const isInScope = ({ morning }: Entry) => morning <= morningDate;

  return {
    entries: unique.filter(isInScope).sort(compareEntries),
    omitted: [
      ...prose.introduction,
      ...repeated.map(({ id, text }) => ({ sourceId: id, reason: 'duplicate' as const, text })),
      ...unique
        .filter((entry) => !isInScope(entry))
        .map(({ id }) => ({ sourceId: id, reason: 'after_cutoff' as const, text: null })),
    ],
    warnings: prose.warnings,
  };
}

export function groupByNight(entries: Entry[]): Entry[][] {
  const nights = new Map<string, Entry[]>();
  for (const entry of entries) {
    nights.set(entry.morning, [...(nights.get(entry.morning) ?? []), entry]);
  }
  return [...nights.values()];
}
