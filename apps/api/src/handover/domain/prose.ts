import { addDays, formatDay } from '../../common/calendar.js';
import { expandDayRanges, findDates } from './dates.js';
import type { Entry, OmittedEntry } from './entry.js';

export interface ParsedProse {
  entries: Entry[];
  introduction: OmittedEntry[];
  warnings: string[];
}

export interface NightHeading {
  morning: string | null;
  dates: string[];
  isOnlyDate: boolean;
  warnings: string[];
}

interface Block {
  text: string;
  heading: string | null;
  morning: string | null;
}

interface Section {
  level: number;
  text: string;
  isUsed: boolean;
}

const HEADING = /^(#{1,6})\s+(.*?)\s*#*$/;
const BOLD_LINE = /^\s*(?:\*\*|__)(.+?)(?:\*\*|__):?\s*$/;
const NIGHT_LINE = /^\s*(?:night|shift|morning)\b.*$/i;
const LIST_ITEM = /^(\s*)(?:[-*•]|\d+[.)])\s+/;
const DIVIDER = /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/;
const BLOCK_QUOTE = /^\s*>\s?/;

const LINE_LEVEL = 7;
const NAMES_NIGHT = /\bnights?\b|(?<!\b(?:day|morning|next) )\bshift\b|夜|晚班/i;
const NAMES_HANDOVER = /\b(?:morning|hand ?over)\b/i;
const CLOCK_RANGE =
  /\b(?:[01]?\d|2[0-4])(?:[:.]?[0-5]\d)?\s*(?:[ap]m)?\s*(?:[-–—~→]|to)\s*(?:[01]?\d|2[0-4])(?:[:.]?[0-5]\d)?\s*(?:[ap]m\b|hrs?\b|(?![\d:.]|\s*[a-z]))/gi;
const MORNING_BEFORE = /(?:\bmorning(?: of)?|\bend(?:s|ed|ing)?(?: on)?|早上?)\s*,?\s*$/i;
const MORNING_AFTER = /^\s*(?:morning|早)/i;
const NIGHT_WORDS =
  /\b(?:night|nights|shift|log|logs|of|the|on|from|to|until|ending|ended|handover|morning|evening|early|late|and|into|am|pm|hrs?)\b|夜|晚|早|班|上/gi;
const BRACKETED_NOTE = /\([^)]*\p{L}{3,}[^)]*\)/u;
const ROOM_LIKE_NUMBER = /(?<!\d)(?!20\d\d(?!\d))\d{3,4}(?!\d)/;

export function readNightHeading(heading: string, reference: string): NightHeading {
  const plain = withoutHours(heading, reference);
  const dates = findDates(plain, reference);
  if (dates.length === 0) return { morning: null, dates: [], isOnlyDate: false, warnings: [] };

  const text = expandDayRanges(plain);
  const written = dates.map(({ date }) => date);
  const warnings = dates.some((found) => !found.weekdayMatches)
    ? [`Night log heading "${heading}" names a weekday that does not match its date.`]
    : [];
  const isOnlyDate = removeDates(plain, reference).replace(/[\s\d:.,→–—\-/|~&]+/g, '') === '';

  const [first, last] = [dates[0], dates[dates.length - 1]];
  if (dates.length > 1) {
    if (last.date !== addDays(first.date, 1)) {
      warnings.push(`Night log heading "${heading}" does not describe one night.`);
    }
    return { morning: last.date, dates: written, isOnlyDate, warnings };
  }

  const before = text.slice(0, first.index);
  const after = text.slice(first.index + first.text.length);
  if (MORNING_BEFORE.test(before) || MORNING_AFTER.test(after)) {
    return { morning: first.date, dates: written, isOnlyDate, warnings };
  }
  if (NAMES_HANDOVER.test(heading)) {
    warnings.push(
      `Night log heading "${heading}" gives one date. It was read as the evening the shift began.`,
    );
  }
  return { morning: addDays(first.date, 1), dates: written, isOnlyDate, warnings };
}

function withoutHours(heading: string, reference: string): string {
  const dates = findDates(heading, reference);
  return heading.replace(CLOCK_RANGE, (hours, index: number) => {
    const isPartOfDate = dates.some(
      ({ text }) =>
        heading.indexOf(text) < index + hours.length && index < heading.indexOf(text) + text.length,
    );
    return isPartOfDate ? hours : ' ';
  });
}

function removeDates(heading: string, reference: string): string {
  return findDates(heading, reference)
    .reduce((rest, { text }) => rest.replace(text, ' '), expandDayRanges(heading))
    .replace(/\([^)]*\)/g, ' ')
    .replace(NIGHT_WORDS, ' ');
}

function startsNight(heading: string, night: NightHeading): boolean {
  if (night.morning === null || /\bweek\b|周报/i.test(heading)) return false;
  return night.isOnlyDate || NAMES_NIGHT.test(heading);
}

function newsIn(heading: string, reference: string): string | null {
  const rest = removeDates(withoutHours(heading, reference), reference);
  if (!/\p{L}{2,}/u.test(rest) && !ROOM_LIKE_NUMBER.test(rest)) return null;
  const [, news] = /^[^:]*\d[^:]*:\s+(.+)$/.exec(heading) ?? [];
  return news ?? heading;
}

class ProseReader {
  readonly blocks: Block[] = [];
  readonly introduction: string[] = [];
  readonly warnings: string[] = [];
  private morning: string | null = null;
  private nightLevel = 0;
  private sections: Section[] = [];
  private lines: string[] = [];
  private itemIndent: number | null = null;
  private isAfterBlank = false;
  private isFirstLine = true;

  constructor(private readonly reference: string) {}

  read(line: string): void {
    const heading = HEADING.exec(line);
    if (heading) this.readHeading(heading[2], heading[1].length);
    else if (this.isWrittenAsNight(line)) this.readHeading(plainText(line), LINE_LEVEL);
    else if (DIVIDER.test(line)) this.flush();
    else if (line.trim() === '') this.isAfterBlank = true;
    else this.readText(line);
    if (line.trim() !== '') this.isFirstLine = false;
  }

  finish(): void {
    this.flush();
    this.closeSections(0);
  }

  private isWrittenAsNight(line: string): boolean {
    if (!BOLD_LINE.test(line) && !NIGHT_LINE.test(line)) return false;
    return readNightHeading(plainText(line), this.reference).isOnlyDate;
  }

  private readHeading(text: string, level: number): void {
    this.flush();
    this.closeSections(level);
    const night = readNightHeading(text, this.reference);

    if (startsNight(text, night) && !this.isWithinNight(text, night, level)) {
      this.closeSections(0);
      this.morning = night.morning;
      this.nightLevel = level;
      this.warnings.push(...night.warnings);
      const news = newsIn(text, this.reference);
      if (news) this.addBlock(news);
      else if (BRACKETED_NOTE.test(text)) this.introduction.push(text);
      return;
    }
    if (this.isFirstLine && !ROOM_LIKE_NUMBER.test(text)) {
      this.introduction.push(text);
      return;
    }
    if (level <= this.nightLevel) {
      this.morning = null;
      this.nightLevel = 0;
    }
    if (this.morning && night.dates.some((date) => !this.isDateOfNight(date))) {
      this.warnings.push(
        `Heading "${text}" gives another date. Its notes were kept with the night ending ${formatDay(this.morning)}.`,
      );
    }
    for (const section of this.sections) section.isUsed = true;
    this.sections.push({ level, text, isUsed: false });
  }

  private isWithinNight(text: string, { dates }: NightHeading, level: number): boolean {
    if (this.morning === null || level <= this.nightLevel || NAMES_NIGHT.test(text)) return false;
    return dates.every((date) => this.isDateOfNight(date));
  }

  private isDateOfNight(date: string): boolean {
    return this.morning !== null && [this.morning, addDays(this.morning, -1)].includes(date);
  }

  private readText(line: string): void {
    const indent = line.length - line.trimStart().length;
    if (this.isAfterBlank && (this.itemIndent === null || indent <= this.itemIndent)) this.flush();
    this.isAfterBlank = false;
    const item = LIST_ITEM.exec(line);
    const isNested = item && this.itemIndent !== null && item[1].length > this.itemIndent;
    if (item && !isNested) {
      this.flush();
      this.itemIndent = item[1].length;
      this.lines = [line.replace(LIST_ITEM, '')];
      return;
    }
    this.lines.push(line);
  }

  private flush(): void {
    const text = this.lines.join('\n').trim();
    this.lines = [];
    this.itemIndent = null;
    this.isAfterBlank = false;
    if (!text) return;
    if (this.morning === null && BLOCK_QUOTE.test(text) && !/\d{2,}/.test(text)) {
      this.introduction.push(text);
      return;
    }
    this.addBlock(text);
  }

  private addBlock(text: string): void {
    for (const section of this.sections) section.isUsed = true;
    const heading = this.sections.map((section) => section.text).join(' / ') || null;
    this.blocks.push({ text, heading, morning: this.morning });
  }

  private closeSections(level: number): void {
    const closing = this.sections.filter((section) => section.level >= level);
    this.sections = this.sections.filter((section) => section.level < level);
    for (const { text, isUsed } of closing) if (!isUsed) this.addBlock(text);
  }
}

function plainText(line: string): string {
  return (BOLD_LINE.exec(line)?.[1] ?? line).trim();
}

export function parseProse(text: string, morningDate: string): ParsedProse {
  const reader = new ProseReader(morningDate);
  for (const line of text.split(/\r?\n/)) reader.read(line);
  reader.finish();

  const counts = new Map<string, number>();
  const nextId = (group: string) => {
    const position = (counts.get(group) ?? 0) + 1;
    counts.set(group, position);
    return `log-${group}-${String(position).padStart(2, '0')}`;
  };

  const introduction = reader.introduction.map((intro) => ({
    sourceId: nextId('introduction'),
    reason: 'introduction' as const,
    text: intro,
  }));
  const entries = reader.blocks.map((block): Entry => ({
    id: nextId(block.morning ?? 'undated'),
    kind: 'prose',
    text: block.text,
    heading: block.heading,
    morning: block.morning ?? morningDate,
    timestamp: null,
    type: null,
    room: null,
    guest: null,
    status: null,
    isDated: block.morning !== null,
  }));

  const warnings = [...reader.warnings];
  if (counts.has('undated')) {
    warnings.push(
      'Part of the night log has no readable date. It is shown with this morning and marked.',
    );
  }
  return { entries, introduction, warnings };
}
