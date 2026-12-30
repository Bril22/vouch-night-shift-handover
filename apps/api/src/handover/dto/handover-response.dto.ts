import { ApiExtraModels, ApiProperty, getSchemaPath } from '@nestjs/swagger';
import { OMIT_REASONS, type OmitReason, type OmittedEntry } from '../domain/entry.js';
import { FLAG_CODES, type Flag, type FlagCode } from '../domain/flags.js';
import type { HandoverItem, HistoryLine } from '../domain/items.js';
import { PRIORITIES, type Priority } from '../domain/priority.js';
import { STATES, type State } from '../domain/progress.js';

export class FlagDto implements Flag {
  @ApiProperty({ enum: FLAG_CODES })
  code: FlagCode;

  @ApiProperty({ example: 'No approval is on record.' })
  message: string;
}

export class HistoryLineDto implements HistoryLine {
  @ApiProperty({ example: 'evt_0014' })
  ref: string;

  @ApiProperty({ example: '2026-05-30' })
  morning: string;

  @ApiProperty()
  text: string;
}

export class HandoverItemDto implements HandoverItem {
  @ApiProperty({ example: 'deposit-309' })
  id: string;

  @ApiProperty({ example: 'Room 309: The SGD 100 deposit was never collected.' })
  text: string;

  @ApiProperty({ enum: PRIORITIES })
  priority: Priority;

  @ApiProperty({ enum: STATES })
  state: State;

  @ApiProperty({ type: [String], description: 'Keys of `sources`', example: ['evt_0014'] })
  refs: string[];

  @ApiProperty({ type: [String], example: ['309'] })
  rooms: string[];

  @ApiProperty({ type: String, nullable: true, example: 'Flag to finance before checkout.' })
  action: string | null;

  @ApiProperty({ type: [FlagDto], description: 'What to check before acting' })
  flags: FlagDto[];

  @ApiProperty({ type: [HistoryLineDto], description: 'The thread across nights, oldest first' })
  history: HistoryLineDto[];
}

export class SourceDto {
  @ApiProperty({ description: 'The original text, word for word' })
  text: string;

  @ApiProperty({ type: String, nullable: true, description: 'The heading above a free-text note' })
  heading: string | null;

  @ApiProperty({ enum: ['event', 'prose'] })
  kind: 'event' | 'prose';

  @ApiProperty({ type: String, nullable: true, example: '2026-05-30' })
  morning: string | null;

  @ApiProperty({ type: String, nullable: true, example: '2026-05-30T00:45:00+08:00' })
  timestamp: string | null;

  @ApiProperty({ type: String, nullable: true, example: '2026-05-30 00:45' })
  localTime: string | null;

  @ApiProperty({ type: String, nullable: true })
  type: string | null;

  @ApiProperty({ type: String, nullable: true })
  room: string | null;

  @ApiProperty({ type: String, nullable: true })
  guest: string | null;

  @ApiProperty({ type: String, nullable: true })
  status: string | null;
}

export class OmittedEntryDto implements OmittedEntry {
  @ApiProperty({ example: 'log-2026-05-28-01' })
  sourceId: string;

  @ApiProperty({ enum: OMIT_REASONS })
  reason: OmitReason;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'The original text. null for entries after 07:00 on the chosen morning.',
  })
  text: string | null;
}

export class HandoverHotelDto {
  @ApiProperty({ example: 'lumen-sg' })
  id: string;

  @ApiProperty({ example: 'Lumen Boutique Hotel' })
  name: string;
}

@ApiExtraModels(SourceDto)
export class HandoverDto {
  @ApiProperty({ format: 'uuid', description: 'Find the matching log lines with this ID' })
  requestId: string;

  @ApiProperty()
  hotel: HandoverHotelDto;

  @ApiProperty({ example: '2026-05-30' })
  morningDate: string;

  @ApiProperty({ type: [HandoverItemDto], description: 'Most urgent first' })
  items: HandoverItemDto[];

  @ApiProperty({
    type: 'object',
    additionalProperties: { $ref: getSchemaPath(SourceDto) },
    description: 'Original text by source ID, for every ref in `items`',
  })
  sources: Record<string, SourceDto>;

  @ApiProperty({ type: [String], description: 'Never empty when the feed looks incomplete' })
  warnings: string[];

  @ApiProperty({ type: [OmittedEntryDto], description: 'Entries that are not in `items`, and why' })
  omitted: OmittedEntryDto[];
}
