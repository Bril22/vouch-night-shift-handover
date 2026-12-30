export type EntryKind = 'event' | 'prose';

export interface Entry {
  id: string;
  kind: EntryKind;
  text: string;
  heading: string | null;
  morning: string;
  timestamp: string | null;
  type: string | null;
  room: string | null;
  guest: string | null;
  status: string | null;
  isDated: boolean;
}

export type OmitReason =
  'after_cutoff' | 'duplicate' | 'introduction' | 'nothing_to_report' | 'closed_on_earlier_night';

export interface OmittedEntry {
  sourceId: string;
  reason: OmitReason;
  text: string | null;
}
