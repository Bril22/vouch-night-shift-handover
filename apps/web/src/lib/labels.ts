import type { ItemState, OmitReason, Priority, Source } from './types';

export const STATE_LABELS: Record<ItemState, string> = {
  new_tonight: 'New tonight',
  still_open: 'Still open',
  newly_resolved: 'Newly resolved',
  resolved_earlier: 'Resolved earlier',
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  act: 'Act now',
  pending: 'Pending',
  fyi: 'FYI',
};

export const OMIT_LABELS: Record<OmitReason, string> = {
  closed_on_earlier_night: 'Routine, closed on an earlier night',
  nothing_to_report: 'Nothing to report',
  duplicate: 'Sent twice',
  introduction: 'Introduction of the log',
  after_cutoff: 'Happened after 07:00 on this morning',
};

export function describeSource(source: Source): string {
  const { kind, localTime, morning, heading, room, guest, status } = source;
  return [
    kind === 'event' ? 'System log' : 'Handwritten log',
    localTime ?? (morning ? `night ending ${morning}` : 'no date'),
    heading,
    room && `room ${room}`,
    guest,
    status && `status: ${status}`,
  ]
    .filter(Boolean)
    .join(' · ');
}
