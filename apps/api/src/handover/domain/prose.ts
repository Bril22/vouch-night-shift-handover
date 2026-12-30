import { addDays } from '../../common/calendar.js';
import { findDates } from './dates.js';
import type { Entry } from './entry.js';

export interface ParsedProse {
  entries: Entry[];
  warnings: string[];
}

interface Block {
  text: string;
  morning: string | null;
}

const HEADING = /^(#{1,6})\s+(.*)$/;
const LIST_ITEM = /^\s{0,3}(?:[-*•]|\d+[.)])\s+/;
const DIVIDER = /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/;
const BLOCK_QUOTE = /^\s*>/;

export function readNightHeading(
  heading: string,
  reference: string,
): { morning: string | null; warnings: string[] } {
  const dates = findDates(heading, reference);
  if (dates.length === 0) return { morning: null, warnings: [] };

  const warnings = dates.some((found) => !found.weekdayMatches)
    ? [`Night log heading "${heading}" names a weekday that does not match its date.`]
    : [];
  if (dates.length === 1) {
    const namesMorning = /morning|早/i.test(heading) && !/night|夜|晚/i.test(heading);
    return { morning: namesMorning ? dates[0].date : addDays(dates[0].date, 1), warnings };
  }

  const [evening, morning] = [dates[0].date, dates[dates.length - 1].date];
  if (morning !== addDays(evening, 1)) {
    warnings.push(`Night log heading "${heading}" does not describe one night.`);
  }
  return { morning, warnings };
}

function splitBlocks(text: string, reference: string): { blocks: Block[]; warnings: string[] } {
  const blocks: Block[] = [];
  const warnings: string[] = [];
  let morning: string | null = null;
  let nightLevel = 0;
  let lines: string[] = [];

  const flush = () => {
    const block = lines.join('\n').trim();
    if (block) blocks.push({ text: block, morning });
    lines = [];
  };

  for (const line of text.split(/\r?\n/)) {
    const heading = HEADING.exec(line);
    if (heading) {
      flush();
      const level = heading[1].length;
      const night = readNightHeading(heading[2], reference);
      warnings.push(...night.warnings);
      if (night.morning || level <= nightLevel) {
        morning = night.morning;
        nightLevel = level;
      }
    } else if (line.trim() === '' || DIVIDER.test(line)) {
      flush();
    } else if (BLOCK_QUOTE.test(line) && morning === null) {
      flush();
    } else if (LIST_ITEM.test(line)) {
      flush();
      lines = [line.replace(LIST_ITEM, '')];
    } else {
      lines.push(line);
    }
  }
  flush();
  return { blocks, warnings };
}

export function parseProse(text: string, morningDate: string): ParsedProse {
  const { blocks, warnings } = splitBlocks(text, morningDate);
  const counts = new Map<string, number>();

  const entries = blocks.map((block): Entry => {
    const night = block.morning ?? 'undated';
    const position = (counts.get(night) ?? 0) + 1;
    counts.set(night, position);
    return {
      id: `log-${night}-${String(position).padStart(2, '0')}`,
      kind: 'prose',
      text: block.text,
      morning: block.morning ?? morningDate,
      timestamp: null,
      type: null,
      room: null,
      guest: null,
      status: null,
      isDated: block.morning !== null,
    };
  });

  if (counts.has('undated')) {
    warnings.push(
      'Part of the night log has no readable date. It is shown with this morning and marked.',
    );
  }
  return { entries, warnings };
}
