import type { Fact } from './fact.js';
import { type Track, hasOtherGuest, signalOf } from './track.js';

export type State = 'still_open' | 'newly_resolved' | 'new_tonight' | 'resolved_earlier';

export interface Progress {
  state: State;
  isOpen: boolean;
  openedOn: string;
  reopenedAfter: string | null;
  latest: Fact;
  openFacts: Fact[];
}

interface Episode {
  openedOn: string;
  closedOn: string | null;
  openFacts: Fact[];
  closedBy: Fact | null;
}

function canClose(fact: Fact, openFacts: Fact[]): boolean {
  return openFacts.some(
    (open) => open.topic === fact.topic && !hasOtherGuest(open.entry, fact.entry),
  );
}

function readEpisodes(facts: Fact[], forcedOpen: ReadonlySet<Fact>): Episode[] {
  const episodes: Episode[] = [];
  const mornings = [...new Set(facts.map((fact) => fact.entry.morning))];

  for (const morning of mornings) {
    const tonight = facts.filter((fact) => fact.entry.morning === morning);
    const opens = tonight.filter((fact) => signalOf(fact) === 'open' || forcedOpen.has(fact));
    let current = episodes.at(-1);

    if (opens.length > 0) {
      if (!current || current.closedOn) {
        current = { openedOn: morning, closedOn: null, openFacts: [], closedBy: null };
        episodes.push(current);
      }
      current.openFacts.push(...opens);
    }
    if (!current || current.closedOn) continue;

    const { openFacts } = current;
    const closing = tonight
      .filter((fact) => signalOf(fact) === 'closed' && !forcedOpen.has(fact))
      .filter((fact) => canClose(fact, openFacts))
      .at(-1);
    if (closing && isLastWord(closing, opens)) {
      current.closedOn = morning;
      current.closedBy = closing;
    }
  }
  return episodes;
}

function isLastWord(closing: Fact, opens: Fact[]): boolean {
  const closedAt = closing.entry.timestamp;
  return opens.every(({ entry }) => {
    if (closedAt === null || entry.timestamp === null) return false;
    return Date.parse(entry.timestamp) <= Date.parse(closedAt);
  });
}

export function progressOf(
  track: Track,
  morning: string,
  forcedOpen: ReadonlySet<Fact> = new Set(),
): Progress | null {
  const facts = track.facts.filter((fact) => fact.entry.morning <= morning);
  const last = facts.at(-1);
  if (!last) return null;

  const episodes = readEpisodes(facts, forcedOpen);
  const current = episodes.at(-1);
  const happenedTonight = last.entry.morning === morning;

  if (!current || (current.closedOn && current.closedOn < morning && happenedTonight)) {
    if (!happenedTonight) return null;
    return {
      state: 'new_tonight',
      isOpen: false,
      openedOn: morning,
      reopenedAfter: null,
      latest: last,
      openFacts: [],
    };
  }

  const { openedOn, closedOn, openFacts, closedBy } = current;
  if (closedOn && closedOn < morning && openedOn === closedOn) return null;
  return {
    state: stateOf(openedOn, closedOn, morning),
    isOpen: closedOn === null,
    openedOn,
    reopenedAfter: closedOn === null ? (episodes.at(-2)?.closedOn ?? null) : null,
    latest: closedBy ?? openFacts[openFacts.length - 1],
    openFacts,
  };
}

function stateOf(openedOn: string, closedOn: string | null, morning: string): State {
  if (openedOn === morning) return 'new_tonight';
  if (closedOn === null) return 'still_open';
  return closedOn === morning ? 'newly_resolved' : 'resolved_earlier';
}
