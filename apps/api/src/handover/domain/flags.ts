import { formatDay } from '../../common/calendar.js';
import { resolveDates } from './dates.js';
import { type Fact, GAPS, type Gap, type Topic } from './fact.js';
import type { Progress } from './progress.js';
import { shiftEnd } from './shift.js';
import {
  type Track,
  type UnfinishedStay,
  contradictsStatus,
  isClosedStatus,
  isStay,
} from './track.js';

export const FLAG_CODES = [
  ...GAPS,
  'missing_room',
  'assumed_fix',
  'ambiguous_date',
  'date_passed',
  'deadline_passed',
  'reopened',
  'status_mismatch',
  'maybe_finished',
  'room_in_use',
  'original_text',
  'undated',
] as const;
export type FlagCode = (typeof FLAG_CODES)[number];

export interface Flag {
  code: FlagCode;
  message: string;
}

export interface Night {
  morning: string;
  offset: string;
}

const GAP_MESSAGES: Record<Gap, string> = {
  no_evidence: 'The log records no evidence for this.',
  no_approval: 'No approval is on record.',
  unverified_claim: 'This rests on a claim that staff could not verify.',
  contradicts_record: 'What staff saw does not match the record.',
  unclear: 'The note is unclear.',
  embedded_instructions:
    'The note contains instructions aimed at this tool. They were not followed.',
};

const SHARED_AREA_TOPICS = new Set<Topic>(['water_leak', 'equipment_fault', 'security', 'other']);
const HOUR_MS = 60 * 60 * 1000;

const listDates = (dates: string[]) => dates.map(formatDay).join(' or ');

export function isDueOn(facts: Fact[], { morning, offset }: Night): boolean {
  return facts.some(({ dates, entry }) =>
    dates.some((mention) => resolveDates(mention, entry, offset).includes(morning)),
  );
}

export function lastDatedFacts(openReports: Fact[][], tracks: Track[], night: Night): Fact[] {
  const lastDated = (facts: Fact[]) =>
    facts.findLast(
      ({ dates, entry }) =>
        entry.morning <= night.morning &&
        dates.some((mention) => resolveDates(mention, entry, night.offset).length > 0),
    );
  const dated = openReports.flatMap((facts) => lastDated(facts) ?? []);
  if (dated.length > 0) return [...new Set(dated)];
  return tracks.filter(isStay).flatMap(({ facts }) => lastDated(facts) ?? []);
}

export function dateFlags(fact: Fact, { morning, offset }: Night): Flag[] {
  const flags: Flag[] = [];
  const resolved = fact.dates
    .map((mention) => ({ mention, dates: resolveDates(mention, fact.entry, offset) }))
    .filter(({ dates }) => dates.length > 0);

  for (const { mention, dates } of resolved.filter((found) => found.dates.length > 1)) {
    const night = `the night ending ${formatDay(fact.entry.morning)}`;
    const isForeign = mention.kind === 'tomorrow' && !/tomorrow/i.test(mention.phrase);
    const words = isForeign ? `"tomorrow" (${mention.phrase})` : `"${mention.phrase}"`;
    flags.push({
      code: 'ambiguous_date',
      message: `${words} was written on ${night}, so it can mean ${listDates(dates)}.`,
    });
  }

  const [lastDue] = resolved.map(({ dates }) => dates).sort((a, b) => b[0].localeCompare(a[0]));
  if (lastDue?.every((date) => date < morning)) {
    flags.push({
      code: 'date_passed',
      message: `The date in the note has passed (${listDates(lastDue)}) and no outcome is logged.`,
    });
  }
  return flags;
}

export function deadlineFlag(tracks: Track[], night: Night): Flag | null {
  const hours = tracks.flatMap(({ facts }) => facts.map((fact) => fact.deadlineHours ?? 0));
  const deadline = Math.max(0, ...hours);
  if (deadline === 0) return null;

  const now = shiftEnd(night.morning, night.offset);
  const late = tracks.filter(({ facts: [first] }) => {
    const { timestamp, morning } = first.entry;
    const startedAt = timestamp ? Date.parse(timestamp) : shiftEnd(morning, night.offset);
    return startedAt + deadline * HOUR_MS < now;
  });
  if (late.length === 0) return null;

  const rooms = late.flatMap(({ room }) => room ?? []);
  const where = rooms.length > 0 ? ` for ${roomLabel(rooms).toLowerCase()}` : '';
  return {
    code: 'deadline_passed',
    message: `The ${deadline}-hour deadline has passed${where}, counted from the first entry about it.`,
  };
}

export function roomLabel(rooms: string[]): string {
  const sorted = [...new Set(rooms)].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  return `${sorted.length > 1 ? 'Rooms' : 'Room'} ${sorted.join(', ')}`;
}

function statusFlag(fact: Fact): Flag | null {
  const { status } = fact;
  if (status === null || !contradictsStatus(fact)) return null;
  const reading = isClosedStatus(status) ? 'unfinished' : 'finished';
  return {
    code: 'status_mismatch',
    message: `The log status is "${status}", but the text describes something ${reading}.`,
  };
}

function factFlags(fact: Fact): Flag[] {
  const flags: Flag[] = fact.gaps.map((gap) => ({ code: gap, message: GAP_MESSAGES[gap] }));
  const status = statusFlag(fact);
  if (status) flags.push(status);
  if (fact.effect === 'assumed_resolved') {
    flags.push({
      code: 'assumed_fix',
      message: 'Staff assumed this was fixed. Nobody confirmed it.',
    });
  }
  if (!fact.isVerified) {
    flags.push({
      code: 'original_text',
      message: 'No checked summary is available, so the original note is shown.',
    });
  }
  if (!fact.entry.isDated) {
    flags.push({ code: 'undated', message: 'The log gives no date for this note.' });
  }
  return flags;
}

export function collectFlags(
  progress: Progress,
  tracks: Track[],
  night: Night,
  unfinishedStays: UnfinishedStay[],
): Flag[] {
  const { latest, isOpen, reopenedAfter, unconfirmedClose } = progress;
  const openReports = progress.openReports.map(({ facts }) => facts);
  const openFacts = openReports.flat();
  const flags = (isOpen ? openFacts : [latest]).flatMap(factFlags);

  if (isOpen) {
    flags.push(
      ...lastDatedFacts(openReports, tracks, night).flatMap((fact) => dateFlags(fact, night)),
    );
    const deadline = deadlineFlag(tracks, night);
    if (deadline) flags.push(deadline);
    if (tracks.every(({ room }) => room === null) && !latest.entry.guest) {
      if (!SHARED_AREA_TOPICS.has(latest.topic)) {
        flags.push({ code: 'missing_room', message: 'No room or guest is recorded.' });
      }
    }
    if (reopenedAfter) {
      flags.push({
        code: 'reopened',
        message: `Marked settled on the night ending ${formatDay(reopenedAfter)}, then raised again.`,
      });
    }
  }
  if (unconfirmedClose) {
    const since = formatDay(unconfirmedClose.entry.morning);
    flags.push({
      code: 'maybe_finished',
      message: `A note from the night ending ${since} says something here is finished, but not clearly this. Read the original notes and confirm.`,
    });
  }
  for (const { checkIn, earlier } of unfinishedStays) {
    if (!openFacts.includes(checkIn)) continue;
    const since = formatDay(earlier.entry.morning);
    flags.push({
      code: 'room_in_use',
      message: `An entry from the night ending ${since} has an open matter for a guest in this room, and no checkout is logged. Confirm who is in the room.`,
    });
  }
  return [...new Map(flags.map((flag) => [flag.message, flag])).values()];
}
