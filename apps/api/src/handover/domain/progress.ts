import type { Fact, Topic } from './fact.js';
import { type Track, hasOtherGuest, signalOf } from './track.js';
import { shareSubject } from './words.js';

export const STATES = ['new_tonight', 'newly_resolved', 'still_open', 'resolved_earlier'] as const;
export type State = (typeof STATES)[number];

export interface Progress {
  state: State;
  isOpen: boolean;
  openedOn: string;
  reopenedAfter: string | null;
  latest: Fact;
  openMatters: Fact[][];
  unconfirmedClose: Fact | null;
}

interface Matter {
  facts: Fact[];
  isClosed: boolean;
}

interface Episode {
  openedOn: string;
  closedOn: string | null;
  closedBy: Fact | null;
  matters: Matter[];
  unconfirmedClose: Fact | null;
}

const MIXED_TOPICS = new Set<Topic>([
  'room_fault',
  'equipment_fault',
  'charge',
  'guest_request',
  'service_complaint',
  'security',
  'parcel',
  'keycard',
]);

function isAbout(fact: Fact, { facts }: Matter): boolean {
  if (facts.some(({ entry }) => hasOtherGuest(entry, fact.entry))) return false;
  if (facts[0].topic !== fact.topic) return false;
  return (
    !MIXED_TOPICS.has(fact.topic) ||
    facts.some(({ summary }) => shareSubject(summary, fact.summary))
  );
}

function addOpenFact(matters: Matter[], fact: Fact): void {
  const isNewMatter = MIXED_TOPICS.has(fact.topic) && fact.effect === 'opens';
  const known = isNewMatter
    ? undefined
    : matters.findLast((matter) => !matter.isClosed && isAbout(fact, matter));
  if (known) known.facts.push(fact);
  else matters.push({ facts: [fact], isClosed: false });
}

function msAfter(closing: Fact, { entry }: Fact): number | null {
  if (closing.entry.timestamp === null || entry.timestamp === null) return null;
  return Date.parse(entry.timestamp) - Date.parse(closing.entry.timestamp);
}

function sameNight(closing: Fact, { facts }: Matter): Fact[] {
  return facts.filter(({ entry }) => entry.morning === closing.entry.morning);
}

function isLastWord(closing: Fact, matter: Matter): boolean {
  return sameNight(closing, matter).every((fact) => {
    const gap = msAfter(closing, fact);
    return gap !== null && gap <= 0;
  });
}

function cameBack(closing: Fact, matter: Matter): boolean {
  return sameNight(closing, matter).some((fact) => (msAfter(closing, fact) ?? 0) > 0);
}

function applyClose(episode: Episode, closing: Fact): void {
  const candidates = episode.matters.filter(
    (matter) => !matter.isClosed && isAbout(closing, matter),
  );
  const isAmbiguous = candidates.length > 1 && MIXED_TOPICS.has(closing.topic);
  const closed = isAmbiguous ? [] : candidates.filter((matter) => isLastWord(closing, matter));
  for (const matter of closed) matter.isClosed = true;

  if (episode.matters.every((matter) => matter.isClosed)) {
    episode.closedOn = closing.entry.morning;
    episode.closedBy = closing;
  } else if (
    closed.length === 0 &&
    soundsFinished(closing) &&
    !candidates.some((matter) => cameBack(closing, matter))
  ) {
    episode.unconfirmedClose = closing;
  }
}

function soundsFinished({ effect, topic }: Fact): boolean {
  return effect === 'resolves' || topic === 'check_out';
}

function readEpisodes(facts: Fact[], forcedOpen: ReadonlySet<Fact>): Episode[] {
  const episodes: Episode[] = [];
  const isOpening = (fact: Fact) => signalOf(fact) === 'open' || forcedOpen.has(fact);

  for (const morning of new Set(facts.map((fact) => fact.entry.morning))) {
    const tonight = facts.filter((fact) => fact.entry.morning === morning);
    const opening = tonight.filter(isOpening);
    let current = episodes.at(-1);

    if (opening.length > 0) {
      if (!current || current.closedOn) {
        current = {
          openedOn: morning,
          closedOn: null,
          closedBy: null,
          matters: [],
          unconfirmedClose: null,
        };
        episodes.push(current);
      }
      current.unconfirmedClose = null;
      for (const fact of opening) addOpenFact(current.matters, fact);
    }
    for (const fact of tonight) {
      if (!current || current.closedOn) break;
      if (signalOf(fact) === 'closed' && !forcedOpen.has(fact)) applyClose(current, fact);
    }
  }
  return episodes;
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
      openMatters: [],
      unconfirmedClose: null,
    };
  }

  const { openedOn, closedOn, closedBy, matters, unconfirmedClose } = current;
  if (closedOn && closedOn < morning && openedOn === closedOn) return null;
  const openMatters = matters.filter(({ isClosed }) => !isClosed).map((matter) => matter.facts);
  const openFacts = new Set(openMatters.flat());
  return {
    state: stateOf(openedOn, closedOn, morning),
    isOpen: closedOn === null,
    openedOn,
    reopenedAfter: closedOn === null ? (episodes.at(-2)?.closedOn ?? null) : null,
    latest: closedBy ?? facts.findLast((fact) => openFacts.has(fact)) ?? last,
    openMatters,
    unconfirmedClose: closedOn === null ? unconfirmedClose : null,
  };
}

function stateOf(openedOn: string, closedOn: string | null, morning: string): State {
  if (openedOn === morning) return 'new_tonight';
  if (closedOn === null) return 'still_open';
  return closedOn === morning ? 'newly_resolved' : 'resolved_earlier';
}
