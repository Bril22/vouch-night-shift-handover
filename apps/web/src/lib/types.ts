export type Priority = 'act' | 'pending' | 'fyi';
export type ItemState = 'still_open' | 'newly_resolved' | 'new_tonight' | 'resolved_earlier';
export type OmitReason =
  'after_cutoff' | 'duplicate' | 'introduction' | 'nothing_to_report' | 'closed_on_earlier_night';

export interface HotelEvent {
  id: string;
  timestamp: string;
  type: string;
  room: string | null;
  guest: string | null;
  description: string;
  status: string;
}

export interface NightInput {
  hotel: { id: string; name: string; timezone: string };
  events: HotelEvent[];
  proseText: string;
}

export interface HandoverItem {
  id: string;
  text: string;
  priority: Priority;
  state: ItemState;
  refs: string[];
  rooms: string[];
  action: string | null;
  flags: { code: string; message: string }[];
  history: { ref: string; morning: string; text: string }[];
}

export interface Source {
  text: string;
  heading: string | null;
  kind: 'event' | 'prose';
  morning: string | null;
  localTime: string | null;
  room: string | null;
  guest: string | null;
  status: string | null;
}

export interface Handover {
  requestId: string;
  morningDate: string;
  items: HandoverItem[];
  sources: Record<string, Source>;
  warnings: string[];
  omitted: { sourceId: string; reason: OmitReason; text: string | null }[];
}
