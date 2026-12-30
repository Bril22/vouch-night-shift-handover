import { z } from 'zod';
import { DATE_KINDS, type DateMention } from './dates.js';
import type { Entry } from './entry.js';

export const TOPICS = [
  'immigration_reporting',
  'identity_check',
  'deposit',
  'charge',
  'check_in',
  'check_out',
  'occupancy',
  'room_fault',
  'equipment_fault',
  'water_leak',
  'locked_belongings',
  'security',
  'health',
  'noise',
  'service_complaint',
  'keycard',
  'parcel',
  'guest_request',
  'other',
] as const;

export const EFFECTS = ['opens', 'continues', 'resolves', 'assumed_resolved', 'info'] as const;

export const GAPS = [
  'no_evidence',
  'no_approval',
  'unverified_claim',
  'contradicts_record',
  'unclear',
  'embedded_instructions',
] as const;

export type Topic = (typeof TOPICS)[number];
export type Effect = (typeof EFFECTS)[number];
export type Gap = (typeof GAPS)[number];

export const factReadingSchema = z.object({
  quote: z.string(),
  summary: z.string(),
  subject: z.string(),
  names: z.array(z.string()),
  topic: z.enum(TOPICS),
  rooms: z.array(z.string()),
  effect: z.enum(EFFECTS),
  action: z.string().nullable(),
  dates: z.array(z.object({ phrase: z.string(), kind: z.enum(DATE_KINDS) })),
  deadlineHours: z.number().nullable(),
  gaps: z.array(z.enum(GAPS)),
});

export const nightReadingSchema = z.object({
  entries: z.array(z.object({ sourceId: z.string(), facts: z.array(factReadingSchema) })),
});

export type FactReading = z.infer<typeof factReadingSchema>;
export type NightReading = z.infer<typeof nightReadingSchema>;

export interface Fact {
  entry: Entry;
  status: string | null;
  summary: string;
  subject: string;
  isVerified: boolean;
  topic: Topic;
  rooms: string[];
  effect: Effect;
  action: string | null;
  dates: DateMention[];
  deadlineHours: number | null;
  gaps: Gap[];
}
