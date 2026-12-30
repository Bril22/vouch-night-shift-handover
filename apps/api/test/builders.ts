import type { Entry } from '../src/handover/domain/entry.js';
import type { Fact, FactReading } from '../src/handover/domain/fact.js';

export function makeEntry(change: Partial<Entry> = {}): Entry {
  return {
    id: 'evt_1',
    kind: 'event',
    text: 'Aircon not cooling in 501.',
    heading: null,
    morning: '2026-05-30',
    timestamp: '2026-05-30T01:00:00+08:00',
    type: 'maintenance',
    room: '501',
    guest: null,
    status: 'unresolved',
    isDated: true,
    ...change,
  };
}

export function makeReading(change: Partial<FactReading> = {}): FactReading {
  return {
    quote: 'Aircon not cooling',
    summary: 'The aircon is not cooling.',
    subject: 'aircon',
    names: [],
    topic: 'room_fault',
    rooms: ['501'],
    effect: 'opens',
    action: null,
    dates: [],
    deadlineHours: null,
    gaps: [],
    ...change,
  };
}

export function makeFact({
  entry,
  ...change
}: Partial<Omit<Fact, 'entry'>> & { entry?: Partial<Entry> } = {}): Fact {
  const source = makeEntry(entry);
  return {
    entry: source,
    status: source.status,
    summary: 'The aircon is not cooling.',
    subject: 'aircon',
    isVerified: true,
    topic: 'room_fault',
    rooms: source.room ? [source.room] : [],
    effect: source.status === 'resolved' ? 'resolves' : 'opens',
    action: null,
    dates: [],
    deadlineHours: null,
    gaps: [],
    ...change,
  };
}

export function nightOf(morning: string, change: Partial<Entry> = {}): Partial<Entry> {
  return {
    id: `evt_${morning}`,
    morning,
    timestamp: `${morning}T01:00:00+08:00`,
    ...change,
  };
}

export function proseNight(morning: string, change: Partial<Entry> = {}): Partial<Entry> {
  return {
    id: `log_${morning}`,
    kind: 'prose',
    morning,
    timestamp: null,
    status: null,
    type: null,
    room: null,
    ...change,
  };
}
