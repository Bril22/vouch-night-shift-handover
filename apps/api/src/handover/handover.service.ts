import { Injectable, Logger } from '@nestjs/common';
import { formatDay } from '../common/calendar.js';
import { collectEntries, groupByNight } from './domain/entries.js';
import type { Entry, OmittedEntry } from './domain/entry.js';
import { type GroundedNight, groundNight } from './domain/grounding.js';
import { type DecidedItem, type HandoverItem, buildItems } from './domain/items.js';
import { missingMornings } from './domain/shift.js';
import type { HandoverRequestDto } from './dto/handover-request.dto.js';
import { NightReader } from './interpreter/night-reader.js';

export interface Source {
  text: string;
  kind: Entry['kind'];
  morning: string | null;
  timestamp: string | null;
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
      omitted,
    });

    const nights = await Promise.all(
      groupByNight(entries).map(async (night) => groundNight(night, await this.reader.read(night))),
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
      sources: citedSources(items, entries),
      warnings: [
        ...feedWarnings(entries, morningDate),
        ...warnings,
        ...rejectionWarnings(rejections),
      ],
      omitted: [
        ...omitted,
        ...nights.flatMap(({ nothingToReport }) =>
          nothingToReport.map((sourceId) => ({ sourceId, reason: 'nothing_to_report' as const })),
        ),
        ...closedEarlier.map(({ id }) => ({
          sourceId: id,
          reason: 'closed_on_earlier_night' as const,
        })),
      ],
    };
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

export function citedSources(items: HandoverItem[], entries: Entry[]): Record<string, Source> {
  const cited = new Set(items.flatMap(({ refs }) => refs));
  return Object.fromEntries(
    entries
      .filter(({ id }) => cited.has(id))
      .map(({ id, isDated, ...entry }) => [
        id,
        { ...entry, morning: isDated ? entry.morning : null },
      ]),
  );
}

export function feedWarnings(entries: Entry[], morningDate: string): string[] {
  if (entries.length === 0) return ['No input received; verify the feed.'];

  const missing = missingMornings(
    entries.map(({ morning }) => morning),
    morningDate,
  );
  return missing.map((morning) =>
    morning === morningDate
      ? `No entries for the night ending ${formatDay(morning)}. This does not mean the night was quiet; verify the feed.`
      : `No entries for the night ending ${formatDay(morning)}. Something may be missing from the history.`,
  );
}

export function rejectionWarnings(rejections: GroundedNight['rejections']): string[] {
  const ids = [...new Set(rejections.map(({ sourceId }) => sourceId))];
  return ids.map(
    (id) =>
      `Part of the reading of ${id} did not match its source and was left out. Read the original note.`,
  );
}
