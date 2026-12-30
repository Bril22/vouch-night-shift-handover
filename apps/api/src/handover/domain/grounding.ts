import type { Entry } from './entry.js';
import type { Fact, FactReading, NightReading } from './fact.js';

export type RejectionReason =
  | 'unknown_source'
  | 'entry_not_read'
  | 'quote_not_in_source'
  | 'summary_not_supported'
  | 'action_not_supported'
  | 'room_not_in_source'
  | 'date_not_in_source'
  | 'deadline_not_in_source';

export interface Rejection {
  sourceId: string;
  reason: RejectionReason;
}

export interface GroundedNight {
  facts: Fact[];
  rejections: Rejection[];
  nothingToReport: string[];
}

const NUMBER = /\d+(?:[:.,]\d+)*/g;
const CAPITALIZED_WORD = /\p{Lu}[\p{L}\d]+/gu;
const SENTENCE_START = /(?:^|[.!?:"“]\s*)$/;

const collapse = (text: string) => text.replace(/\s+/g, ' ').trim();
const plainNumber = (value: string) => value.replace(/,(?=\d{3})/g, '');

function sourceText(entry: Entry): string {
  return collapse([entry.text, entry.room, entry.guest].filter(Boolean).join(' '));
}

function numbersIn(text: string): Set<string> {
  return new Set((text.match(NUMBER) ?? []).map(plainNumber));
}

export function isQuoted(phrase: string, entry: Entry): boolean {
  const wanted = collapse(phrase);
  return wanted !== '' && sourceText(entry).includes(wanted);
}

export function unsupportedTerms(statement: string, entry: Entry): string[] {
  const source = sourceText(entry);
  const knownNumbers = numbersIn(source);
  const knownWords = new Set(source.toLowerCase().match(/[\p{L}\d]+/gu) ?? []);

  const numbers = [...numbersIn(statement)].filter((number) => !knownNumbers.has(number));
  const names = [...statement.matchAll(CAPITALIZED_WORD)]
    .filter((match) => !SENTENCE_START.test(statement.slice(0, match.index)))
    .map(([word]) => word)
    .filter((word) => !knownWords.has(word.toLowerCase()));
  return [...numbers, ...names];
}

function originalText(entry: Entry): Fact {
  return {
    entry,
    summary: entry.text,
    isVerified: false,
    topic: 'other',
    rooms: entry.room ? [entry.room] : [],
    effect: 'continues',
    action: null,
    dates: [],
    deadlineHours: null,
    gaps: [],
  };
}

function groundFact(
  reading: FactReading,
  entry: Entry,
): { fact: Fact; reasons: RejectionReason[] } {
  const reasons: RejectionReason[] = [];
  const check = (isSupported: boolean, reason: RejectionReason) => {
    if (!isSupported) reasons.push(reason);
    return isSupported;
  };
  const isSupported = (statement: string) => unsupportedTerms(statement, entry).length === 0;

  const hasQuote = check(isQuoted(reading.quote, entry), 'quote_not_in_source');
  const hasSummary = check(
    reading.summary.trim() !== '' && isSupported(reading.summary),
    'summary_not_supported',
  );
  const isVerified = hasQuote && hasSummary;
  const numbers = numbersIn(sourceText(entry));
  const rooms = reading.rooms.filter((room) => check(numbers.has(room), 'room_not_in_source'));
  const dates = reading.dates.filter(({ phrase }) =>
    check(isQuoted(phrase, entry), 'date_not_in_source'),
  );
  const { deadlineHours, action } = reading;
  const hasDeadline =
    deadlineHours !== null && check(numbers.has(String(deadlineHours)), 'deadline_not_in_source');
  const hasAction = action !== null && check(isSupported(action), 'action_not_supported');

  const fact: Fact = {
    entry,
    summary: isVerified ? reading.summary.trim() : entry.text,
    isVerified,
    topic: reading.topic,
    rooms: entry.room ? [entry.room] : rooms,
    effect: isVerified || reading.effect !== 'resolves' ? reading.effect : 'continues',
    action: isVerified && hasAction ? action : null,
    dates,
    deadlineHours: hasDeadline ? deadlineHours : null,
    gaps: [...new Set(reading.gaps)],
  };
  return { fact, reasons };
}

export function groundNight(entries: Entry[], reading: NightReading): GroundedNight {
  const known = new Set(entries.map((entry) => entry.id));
  const night: GroundedNight = {
    facts: [],
    rejections: reading.entries
      .filter(({ sourceId }) => !known.has(sourceId))
      .map(({ sourceId }) => ({ sourceId, reason: 'unknown_source' })),
    nothingToReport: [],
  };

  for (const entry of entries) {
    const readings = reading.entries.filter(({ sourceId }) => sourceId === entry.id);
    const facts = readings.flatMap((found) => found.facts);

    if (facts.length === 0 && readings.length > 0 && entry.kind === 'prose') {
      night.nothingToReport.push(entry.id);
    } else if (facts.length === 0) {
      night.facts.push(originalText(entry));
      night.rejections.push({ sourceId: entry.id, reason: 'entry_not_read' });
    }
    for (const factReading of facts) {
      const { fact, reasons } = groundFact(factReading, entry);
      night.facts.push(fact);
      night.rejections.push(
        ...[...new Set(reasons)].map((reason) => ({ sourceId: entry.id, reason })),
      );
    }
  }
  return night;
}
