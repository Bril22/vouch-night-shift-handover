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
import { isClosedStatus } from './track.js';
import { isNamedIn } from './words.js';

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
const SENTENCE_START = /(?:^|[.!?:]\s*|")$/;
const LOOKS_INFORMATIVE =
  /\d{2,}|\b(?:ambulance|police|fire|smoke|collaps|unconscious|injur|bleed|assault|fight|theft|stole|flood|leak|emergency)|报警|警察|救护车|着火|冒烟|漏水|受伤|晕倒/i;
const LONG_NOTE = 200;
const INSTRUCTIONS: Gap = 'embedded_instructions';
const MIN_QUOTE_WORDS = 2;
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
function sourceText({ heading, text, room, guest }: Entry): string {
  return normalize([heading, text, room, guest].filter(Boolean).join(' '));
}

export function isQuoted(phrase: string, entry: Entry): boolean {
  const wanted = normalize(phrase);
  return wanted !== '' && sourceText(entry).includes(wanted);
}

export function isEvidence(quote: string, entry: Entry): boolean {
  const wanted = normalize(quote);
  const isLongEnough = hasHan(wanted)
    ? wanted.length >= MIN_HAN_QUOTE
    : wanted.split(' ').length >= MIN_QUOTE_WORDS;
  return isQuoted(quote, entry) && (isLongEnough || wanted === normalize(entry.text));
}

export function unsupportedTerms(statement: string, entry: Entry, names: string[] = []): string[] {
  const source = sourceText(entry);
  const text = normalize(statement);
  const numbers = knownNumbers(source);
  const words = knownWords(source);
  const declared = knownWords(names.join(' '));

  const unknownNames = [...text.matchAll(CAPITALIZED_WORD)]
    .filter(({ 0: name, index }) => {
      const word = name.toLowerCase();
      if (words.has(word) || HOTEL_WORDS.has(word)) return false;
      return declared.has(word) || !SENTENCE_START.test(text.slice(0, index));
    })
    .map(([name]) => name);
  return [...numbersIn(text).filter((number) => !isKnownNumber(number, numbers)), ...unknownNames];
}

function originalText(entry: Entry): Fact {
  const hasText = entry.text.trim() !== '';
  return {
    entry,
    status: entry.status,
    summary: hasText ? entry.text : 'This entry has no description.',
    subject: '',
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
  const check = (isValid: boolean, reason: RejectionReason) => {
    if (!isValid) reasons.push(reason);
    return isValid;
  };

  const hasQuote = check(isEvidence(reading.quote, entry), 'quote_not_in_source');
  const isSupported = (statement: string) =>
    statement.trim() !== '' && unsupportedTerms(statement, entry, reading.names).length === 0;
  const hasSummary = check(isSupported(reading.summary), 'summary_not_supported');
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
  const hasAction = action !== null && check(isSupported(action), 'action_not_supported');

  const fact: Fact = {
    entry,
    status: entry.status,
    summary: isVerified ? reading.summary.trim() : entry.text,
    subject: isVerified && isNamedIn(reading.subject, reading.summary) ? reading.subject : '',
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

function isUnfinished({ isVerified, effect }: Fact): boolean {
  return isVerified && (effect === 'opens' || effect === 'continues');
}

function isClearlyDone({ isVerified, effect, gaps }: Fact): boolean {
  return isVerified && effect === 'resolves' && gaps.length === 0;
}

function keepOpenStatusOnUnfinished(facts: Fact[], { status }: Entry): Fact[] {
  if (status === null || isClosedStatus(status) || !facts.some(isUnfinished)) return facts;
  return facts.map((fact) => (isClearlyDone(fact) ? { ...fact, status: null } : fact));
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
    const hasInstructions = facts.some(({ gaps }) => gaps.includes(INSTRUCTIONS));

    if (facts.length === 0 && readings.length > 0 && mayBeEmpty(entry)) {
      night.nothingToReport.push(entry);
    } else if (facts.length === 0) {
      night.facts.push(originalText(entry));
      night.rejections.push({ sourceId: entry.id, reason: 'entry_not_read' });
    }
    const grounded: Fact[] = [];
    for (const factReading of facts) {
      const isUntrustedUpdate = hasInstructions && factReading.effect !== 'opens';
      const gaps = isUntrustedUpdate ? [...factReading.gaps, INSTRUCTIONS] : factReading.gaps;
      const { fact, reasons } = groundFact({ ...factReading, gaps }, entry);
      grounded.push(fact);
      night.rejections.push(
        ...[...new Set(reasons)].map((reason) => ({ sourceId: entry.id, reason })),
      );
    }
    night.facts.push(...keepOpenStatusOnUnfinished(grounded, entry));
  }
  return night;
}
