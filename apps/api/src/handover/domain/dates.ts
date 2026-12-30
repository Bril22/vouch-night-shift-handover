import {
  addDays,
  daysBetween,
  isCalendarDate,
  isTimestamp,
  weekdayOf,
} from '../../common/calendar.js';
import type { Entry } from './entry.js';
import { isAfterMidnight } from './shift.js';

export interface FoundDate {
  date: string;
  index: number;
  weekdayMatches: boolean;
}

export const DATE_KINDS = [
  'this_morning',
  'tomorrow',
  'weekday',
  'calendar_date',
  'clock_time',
  'other',
] as const;

export interface DateMention {
  phrase: string;
  kind: (typeof DATE_KINDS)[number];
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTH =
  '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const WEEKDAY = '(?:(sun|mon|tue|wed|thu|fri|sat)[a-z]*\\.?,?\\s+)?';
const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const CHINESE_WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

const DATE_FORMATS: { pattern: RegExp; read: (match: RegExpExecArray) => DateParts }[] = [
  {
    pattern: /\b(\d{4})-(\d{2})-(\d{2})\b/g,
    read: ([, year, month, day]) => ({ year, month: Number(month), day }),
  },
  {
    pattern: new RegExp(
      `\\b${WEEKDAY}(\\d{1,2})(?:st|nd|rd|th)?\\s+${MONTH}\\b(?:,?\\s+(\\d{4}))?`,
      'gi',
    ),
    read: ([, weekday, day, month, year]) => ({ weekday, year, month: monthNumber(month), day }),
  },
  {
    pattern: new RegExp(
      `\\b${WEEKDAY}${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,?\\s+(\\d{4}))?`,
      'gi',
    ),
    read: ([, weekday, month, day, year]) => ({ weekday, year, month: monthNumber(month), day }),
  },
  {
    pattern: /(?:(\d{4})年)?(\d{1,2})月(\d{1,2})[日号]/g,
    read: ([, year, month, day]) => ({ year, month: Number(month), day }),
  },
];

interface DateParts {
  weekday?: string;
  year?: string;
  month: number;
  day: string;
}

function monthNumber(name: string): number {
  return MONTHS.indexOf(name.slice(0, 3).toLowerCase()) + 1;
}

function toDate({ year, month, day }: DateParts, reference: string): string | null {
  const referenceYear = Number(reference.slice(0, 4));
  const years = year ? [Number(year)] : [referenceYear - 1, referenceYear, referenceYear + 1];
  const [closest] = years
    .map((y) => `${y}-${String(month).padStart(2, '0')}-${day.padStart(2, '0')}`)
    .filter(isCalendarDate)
    .sort((a, b) => Math.abs(daysBetween(a, reference)) - Math.abs(daysBetween(b, reference)));
  return closest ?? null;
}

export function findDates(text: string, reference: string): FoundDate[] {
  return DATE_FORMATS.flatMap(({ pattern, read }) =>
    [...text.matchAll(pattern)].flatMap((match) => {
      const parts = read(match as RegExpExecArray);
      const date = toDate(parts, reference);
      if (!date) return [];
      const weekday = parts.weekday?.toLowerCase();
      const weekdayMatches = !weekday || WEEKDAYS[weekdayOf(date)] === weekday;
      return [{ date, index: match.index, weekdayMatches }];
    }),
  ).sort((a, b) => a.index - b.index);
}

function findWeekday(phrase: string): number {
  const english = /\b(sun|mon|tue|wed|thu|fri|sat)/i.exec(phrase);
  if (english) return WEEKDAYS.indexOf(english[1].toLowerCase());
  const chinese = /(?:周|星期|礼拜)([日天一二三四五六])/.exec(phrase);
  return chinese ? CHINESE_WEEKDAYS.indexOf(chinese[1].replace('天', '日')) : -1;
}

function nextWeekday(from: string, weekday: number): string {
  return addDays(from, (weekday - weekdayOf(from) + 7) % 7);
}

export function resolveDates(mention: DateMention, entry: Entry, offset: string): string[] {
  const writtenBeforeMidnight =
    isTimestamp(entry.timestamp) && !isAfterMidnight(entry.timestamp, offset);

  switch (mention.kind) {
    case 'this_morning':
    case 'clock_time':
      return [entry.morning];
    case 'tomorrow':
      return writtenBeforeMidnight ? [entry.morning] : [entry.morning, addDays(entry.morning, 1)];
    case 'weekday': {
      const weekday = findWeekday(mention.phrase);
      return weekday < 0 ? [] : [nextWeekday(entry.morning, weekday)];
    }
    case 'calendar_date':
      return findDates(mention.phrase, entry.morning).map(({ date }) => date);
    case 'other':
      return [];
  }
}
