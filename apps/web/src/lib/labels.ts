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
  after_cutoff: 'happened after 07:00 on this morning',
  duplicate: 'sent twice',
  introduction: 'introduction of the log',
  nothing_to_report: 'nothing to report',
  closed_on_earlier_night: 'routine, closed on an earlier night',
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
