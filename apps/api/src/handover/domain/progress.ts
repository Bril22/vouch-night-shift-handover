import type { Fact } from './fact.js';
import { type Matter, type Report, splitMatters } from './matters.js';
import type { Track } from './track.js';

export const STATES = ['new_tonight', 'newly_resolved', 'still_open', 'resolved_earlier'] as const;
export type State = (typeof STATES)[number];

export interface Progress {
  state: State;
  isOpen: boolean;
  openedOn: string;
  reopenedAfter: string | null;
  facts: Fact[];
  latest: Fact;
  openReports: Report[];
  unconfirmedClose: Fact | null;
}

export function progressOf(
  track: Track,
  morning: string,
  forcedOpen: ReadonlySet<Fact> = new Set(),
): Progress[] {
  const facts = track.facts.filter(({ entry }) => entry.morning <= morning);
  return splitMatters(facts, forcedOpen).flatMap((matter) => describeMatter(matter, morning) ?? []);
}

function describeMatter(matter: Matter, morning: string): Progress | null {
  const { facts, openedOn, closedOn, closedBy, reopenedAfter, unconfirmedClose } = matter;
  const last = facts[facts.length - 1];
  const isRoutine = openedOn === null;
  if (isRoutine && last.entry.morning < morning) return null;
  if (closedOn !== null && closedOn < morning && openedOn === closedOn) return null;

  const openReports = matter.reports.filter(({ isClosed }) => !isClosed);
  return {
    state: isRoutine ? 'new_tonight' : stateOf(openedOn, closedOn, morning),
    isOpen: openReports.length > 0,
    openedOn: openedOn ?? morning,
    reopenedAfter: closedOn === null ? reopenedAfter : null,
    facts,
    latest: closedBy ?? openReports.flatMap(({ current }) => current).at(-1) ?? last,
    openReports,
    unconfirmedClose,
  };
}

function stateOf(openedOn: string, closedOn: string | null, morning: string): State {
  if (openedOn === morning) return 'new_tonight';
  if (closedOn === null) return 'still_open';
  return closedOn === morning ? 'newly_resolved' : 'resolved_earlier';
}
