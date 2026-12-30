import type { Entry } from './entry.js';
import type { Fact, FactReading, Gap, NightReading } from './fact.js';
import {
  containsToken,
  hasHan,
  isKnownNumber,
  knownNumbers,
  knownWords,
  normalize,
  numbersIn,
} from './lexicon.js';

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
  nothingToReport: Entry[];
}

const CAPITALIZED_WORD = /\p{Lu}[\p{Script=Latin}\d]+/gu;
const SENTENCE_START = /(?:^|[.!?:"]\s*)$/;
const LOOKS_INFORMATIVE = /\d{2,}/;
const LONG_NOTE = 200;
const INSTRUCTIONS: Gap = 'embedded_instructions';
const MIN_QUOTE = 8;
const MIN_HAN_QUOTE = 4;

const HOTEL_WORDS = new Set([
  'room',
  'rooms',
  'guest',
  'guests',
  'staff',
  'tv',
  'wifi',
  'wi',
  'fi',
]);
const SENTENCE_OPENERS = new Set(
  `a after all also an and another at because before both building but by checkout card deposit
  during each everyone he her his housekeeping if in it its maintenance management more neither no
  nobody none noise nothing now on one only other our passport passports payment repair repairs
  several she since some someone something still that the their then there these they this those
  three to today tonight two until vendor water when while with`.split(/\s+/),
);

function sourceText({ heading, text, room, guest }: Entry): string {
  return normalize([heading, text, room, guest].filter(Boolean).join(' '));
}

export function isQuoted(phrase: string, entry: Entry): boolean {
  const wanted = normalize(phrase);
  return wanted !== '' && sourceText(entry).includes(wanted);
}

export function isEvidence(quote: string, entry: Entry): boolean {
  const wanted = normalize(quote);
  const isLongEnough = wanted.length >= (hasHan(wanted) ? MIN_HAN_QUOTE : MIN_QUOTE);
  return isQuoted(quote, entry) && (isLongEnough || wanted === normalize(entry.text));
}

export function unsupportedTerms(statement: string, entry: Entry): string[] {
  const source = sourceText(entry);
  const text = normalize(statement);
  const numbers = knownNumbers(source);
  const words = knownWords(source);

  const isKnownOpener = (word: string) =>
    SENTENCE_OPENERS.has(word) ||
    (word.length >= 5 && [...words].some((known) => known.startsWith(word.slice(0, 5))));
  const names = [...text.matchAll(CAPITALIZED_WORD)]
    .filter(({ 0: name, index }) => {
      const word = name.toLowerCase();
      if (words.has(word) || HOTEL_WORDS.has(word)) return false;
      return !(SENTENCE_START.test(text.slice(0, index)) && isKnownOpener(word));
    })
    .map(([name]) => name);
  return [...numbersIn(text).filter((number) => !isKnownNumber(number, numbers)), ...names];
}

function unsupportedInAction(action: string, entry: Entry): string[] {
  const instruction = action.trim();
  return unsupportedTerms(instruction.charAt(0).toLowerCase() + instruction.slice(1), entry);
}

function originalText(entry: Entry): Fact {
  const hasText = entry.text.trim() !== '';
  return {
    entry,
    summary: hasText ? entry.text : 'This entry has no description.',
    isVerified: false,
    topic: 'other',
    rooms: entry.room ? [entry.room] : [],
    effect: 'continues',
    action: null,
    dates: [],
    deadlineHours: null,
    gaps: hasText ? [] : ['unclear'],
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

  const hasQuote = check(isEvidence(reading.quote, entry), 'quote_not_in_source');
  const hasSummary = check(
    reading.summary.trim() !== '' && unsupportedTerms(reading.summary, entry).length === 0,
    'summary_not_supported',
  );
  const isVerified = hasQuote && hasSummary;
  const source = sourceText(entry);
  const rooms = reading.rooms.filter((room) =>
    check(containsToken(source, room), 'room_not_in_source'),
  );
  const dates = reading.dates.filter(({ phrase }) =>
    check(isQuoted(phrase, entry), 'date_not_in_source'),
  );
  const { deadlineHours, action } = reading;
  const hasDeadline =
    deadlineHours !== null &&
    check(isKnownNumber(String(deadlineHours), knownNumbers(source)), 'deadline_not_in_source');
  const hasAction =
    action !== null &&
    check(unsupportedInAction(action, entry).length === 0, 'action_not_supported');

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

function mayBeEmpty({ kind, text }: Entry): boolean {
  return kind === 'prose' && !LOOKS_INFORMATIVE.test(text) && text.length < LONG_NOTE;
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
    const facts = entry.text.trim() === '' ? [] : readings.flatMap((found) => found.facts);
    const gaps = facts.flatMap((fact) => fact.gaps).filter((gap) => gap === INSTRUCTIONS);

    if (facts.length === 0 && readings.length > 0 && mayBeEmpty(entry)) {
      night.nothingToReport.push(entry);
    } else if (facts.length === 0) {
      night.facts.push(originalText(entry));
      night.rejections.push({ sourceId: entry.id, reason: 'entry_not_read' });
    }
    for (const factReading of facts) {
      const { fact, reasons } = groundFact(
        { ...factReading, gaps: [...factReading.gaps, ...gaps] },
        entry,
      );
      night.facts.push(fact);
      night.rejections.push(
        ...[...new Set(reasons)].map((reason) => ({ sourceId: entry.id, reason })),
      );
    }
  }
  return night;
}
