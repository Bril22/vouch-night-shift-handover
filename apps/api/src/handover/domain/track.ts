import { addDays } from '../../common/calendar.js';
import type { Entry } from './entry.js';
import type { Fact, Topic } from './fact.js';

export type Signal = 'open' | 'closed' | 'info';

export interface Track {
  key: string;
  matter: string;
  room: string | null;
  facts: Fact[];
}

export interface UnfinishedStay {
  checkIn: Fact;
  earlier: Fact;
}

const CLOSED_STATUSES = new Set(['resolved', 'closed', 'done', 'complete', 'completed', 'fixed']);
const STAY_TOPICS = new Set<Topic>(['check_in', 'check_out', 'occupancy']);
const STAY = 'stay';
const NOTE = 'note';
const GUEST_MATTERS = new Set<string>(['immigration_reporting', 'identity_check', 'deposit']);

export function isClosedStatus(status: string): boolean {
  return CLOSED_STATUSES.has(status.trim().toLowerCase());
}

export function isInstruction({ gaps }: Fact): boolean {
  return gaps.includes('embedded_instructions');
}

export function isAside({ status, entry }: Fact): boolean {
  return status === null && entry.status !== null;
}

export function contradictsStatus({ status, effect, isVerified }: Fact): boolean {
  if (status === null || !isVerified) return false;
  return isClosedStatus(status)
    ? effect === 'opens' || effect === 'continues'
    : effect === 'resolves';
}

export function signalOf(fact: Fact): Signal {
  const { status, effect } = fact;
  if (contradictsStatus(fact)) return 'open';
  if (status !== null) return isClosedStatus(status) ? 'closed' : 'open';
  if (isInstruction(fact)) return 'open';
  if (effect === 'resolves') return 'closed';
  return effect === 'info' ? 'info' : 'open';
}

export function compareEntries(a: Entry, b: Entry): number {
  if (a.morning !== b.morning) return a.morning < b.morning ? -1 : 1;
  const time = (entry: Entry) => (entry.timestamp ? Date.parse(entry.timestamp) : Infinity);
  if (time(a) !== time(b)) return time(a) - time(b);
  return a.id < b.id ? -1 : Number(a.id > b.id);
}

function matterOf(topic: Topic): string {
  return STAY_TOPICS.has(topic) ? STAY : topic;
}

export function isStay({ matter }: Track): boolean {
  return matter === STAY;
}

export function buildTracks(facts: Fact[]): Track[] {
  const tracks = new Map<string, Track>();
  const sorted = [...facts].sort((a, b) => compareEntries(a.entry, b.entry));

  for (const fact of sorted) {
    const matter = isInstruction(fact) ? NOTE : matterOf(fact.topic);
    const standsAlone = matter === NOTE || fact.topic === 'other';
    const rooms = fact.rooms.length > 0 ? fact.rooms : [null];
    for (const room of rooms) {
      const place = room ?? fact.entry.guest ?? fact.entry.id;
      const key = `${matter}:${standsAlone ? `${fact.entry.id}:` : ''}${place}`;
      const track = tracks.get(key) ?? { key, matter, room, facts: [] };
      track.facts.push(fact);
      tracks.set(key, track);
    }
  }
  return [...tracks.values()];
}

export function findUnfinishedStays(
  tracks: Track[],
  isOpenOn: (track: Track, morning: string) => boolean,
): UnfinishedStay[] {
  return tracks.flatMap((stay) =>
    stay.facts
      .filter(({ topic }) => topic === 'check_in' && isStay(stay) && stay.room !== null)
      .flatMap((checkIn) => {
        const before = addDays(checkIn.entry.morning, -1);
        const matter = tracks.find(
          (track) =>
            track.room === stay.room && GUEST_MATTERS.has(track.matter) && isOpenOn(track, before),
        );
        const earlier = matter?.facts.filter(({ entry }) => entry.morning <= before).at(-1);
        if (!earlier || isSameGuest(checkIn.entry, earlier.entry)) return [];
        if (hasCheckoutBetween(stay, earlier, checkIn)) return [];
        return [{ checkIn, earlier }];
      }),
  );
}

function hasCheckoutBetween(stay: Track, earlier: Fact, checkIn: Fact): boolean {
  return stay.facts.some(
    (fact) =>
      fact.topic === 'check_out' &&
      signalOf(fact) !== 'open' &&
      compareEntries(earlier.entry, fact.entry) <= 0 &&
      compareEntries(fact.entry, checkIn.entry) <= 0,
  );
}

export function isSameGuest(a: Entry, b: Entry): boolean {
  return a.guest !== null && a.guest === b.guest;
}

export function hasOtherGuest(a: Entry, b: Entry): boolean {
  return a.guest !== null && b.guest !== null && a.guest !== b.guest;
}
