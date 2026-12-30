import { Injectable, Logger } from '@nestjs/common';
import { formatDay } from '../common/calendar.js';
import { collectEntries, groupByNight } from './domain/entries.js';
import type { Entry, OmittedEntry } from './domain/entry.js';
import { type GroundedNight, groundNight } from './domain/grounding.js';
import { type DecidedItem, type HandoverItem, buildItems } from './domain/items.js';
import { type NightGap, formatLocalTime, missingNights } from './domain/shift.js';
import type { HandoverRequestDto } from './dto/handover-request.dto.js';
import { NightReader } from './interpreter/night-reader.js';

export interface Source {
  text: string;
  heading: string | null;
  kind: Entry['kind'];
  morning: string | null;
  timestamp: string | null;
  localTime: string | null;
  type: string | null;
  room: string | null;
  guest: string | null;
  status: string | null;
}

export interface Handover {
  requestId: string;
  hotel: { id: string; name: string };
  morningDate: string;
  items: HandoverItem[];
  sources: Record<string, Source>;
  warnings: string[];
  omitted: OmittedEntry[];
}

@Injectable()
export class HandoverService {
  private readonly logger = new Logger(HandoverService.name);

  constructor(private readonly reader: NightReader) {}

  async generate(request: HandoverRequestDto, requestId: string): Promise<Handover> {
    const { hotel, morningDate } = request;
    const context = { requestId, hotelId: hotel.id, morningDate };
    const { entries, omitted, warnings } = collectEntries(request);
    this.logger.log({
      event: 'input.collected',
      ...context,
      entryIds: entries.map(({ id }) => id),
      omitted: omitted.map(({ sourceId, reason }) => ({ sourceId, reason })),
    });

    const nights = await Promise.all(
      groupByNight(entries).map((night) => this.readNight(night, context)),
    );
    const rejections = nights.flatMap((night) => night.rejections);
    for (const rejection of rejections) {
      this.logger.warn({ event: 'statement.rejected', ...context, ...rejection });
    }

    const { decided, closedEarlier } = buildItems(
      nights.flatMap((night) => night.facts),
      { morning: morningDate, offset: hotel.timezone },
    );
    this.logDecisions(decided, context);

    const items = decided.map(({ item }) => item);
    return {
      requestId,
      hotel: { id: hotel.id, name: hotel.name },
      morningDate,
      items,
      sources: citedSources(items, entries, hotel.timezone),
      warnings: [
        ...feedWarnings(entries, morningDate),
        ...warnings,
        ...quietNightWarnings(nights),
        ...rejectionWarnings(rejections),
      ],
      omitted: [
        ...omitted,
        ...nights.flatMap(({ nothingToReport }) =>
          nothingToReport.map(({ id, text }) => ({
            sourceId: id,
            reason: 'nothing_to_report' as const,
            text,
          })),
        ),
        ...closedEarlier.map(({ id, text }) => ({
          sourceId: id,
          reason: 'closed_on_earlier_night' as const,
          text,
        })),
      ],
    };
  }

  private async readNight(entries: Entry[], context: object): Promise<GroundedNight> {
    const night = groundNight(entries, await this.reader.read(entries));
    this.logger.log({
      event: 'night.read',
      ...context,
      night: entries[0].morning,
      entries: entries.length,
      facts: night.facts.length,
      rejected: night.rejections.length,
    });
    return night;
  }

  private logDecisions(decided: DecidedItem[], context: object): void {
    for (const { item, reason, openedOn } of decided) {
      this.logger.log({
        event: 'item.decided',
        ...context,
        itemId: item.id,
        state: item.state,
        openedOn,
        priority: item.priority,
        priorityReason: reason,
        flags: item.flags.map(({ code }) => code),
        refs: item.refs,
      });
    }
    this.logger.log({ event: 'handover.generated', ...context, items: decided.length });
  }
}

export function citedSources(
  items: HandoverItem[],
  entries: Entry[],
  offset: string,
): Record<string, Source> {
  const cited = new Set(items.flatMap(({ refs }) => refs));
  return Object.fromEntries(
    entries
      .filter(({ id }) => cited.has(id))
      .map(({ id, isDated, ...entry }) => [
        id,
        {
          ...entry,
          morning: isDated ? entry.morning : null,
          localTime: entry.timestamp && formatLocalTime(entry.timestamp, offset),
        },
      ]),
  );
}

export function feedWarnings(entries: Entry[], morningDate: string): string[] {
  if (entries.length === 0) return ['No input received; verify the feed.'];

  const mornings = entries.map(({ morning }) => morning);
  return missingNights(mornings, morningDate).map((gap) =>
    gap.to === morningDate
      ? `No entries for ${describeGap(gap)}. This does not mean it was quiet; verify the feed.`
      : `No entries for ${describeGap(gap)}. Something may be missing from the history.`,
  );
}

function describeGap({ from, to }: NightGap): string {
  if (from === to) return `the night ending ${formatDay(from)}`;
  const year = (date: string) =>
    from.slice(0, 4) === to.slice(0, 4) ? '' : ` ${date.slice(0, 4)}`;
  return `the nights ending ${formatDay(from)}${year(from)} to ${formatDay(to)}${year(to)}`;
}

export function quietNightWarnings(nights: GroundedNight[]): string[] {
  return nights
    .filter(({ facts, nothingToReport }) => facts.length === 0 && nothingToReport.length > 0)
    .map(
      ({ nothingToReport: [{ morning }] }) =>
        `Nothing to report was found in the notes of the night ending ${formatDay(morning)}. Check the original notes before treating it as quiet.`,
    );
}

export function rejectionWarnings(rejections: GroundedNight['rejections']): string[] {
  const known = rejections.filter(({ reason }) => reason !== 'unknown_source');
  const ids = [...new Set(known.map(({ sourceId }) => sourceId))];
  const warnings = ids.map(
    (id) =>
      `Part of the reading of ${id} did not match its source and was left out. Read the original note.`,
  );
  if (known.length < rejections.length) {
    warnings.push('The reader returned text about an entry that does not exist. It was left out.');
  }
  return warnings;
}
