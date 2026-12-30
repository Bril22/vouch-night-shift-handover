import type { Entry } from './entry.js';
import type { Fact } from './fact.js';
import {
  type Flag,
  type Night,
  collectFlags,
  isDueOn,
  lastDatedFacts,
  roomLabel,
} from './flags.js';
import { PRIORITIES, type Priority, type PriorityDecision, decidePriority } from './priority.js';
import { type Progress, STATES, type State, progressOf } from './progress.js';
import {
  type Track,
  type UnfinishedStay,
  buildTracks,
  compareEntries,
  findUnfinishedStays,
  isStay,
} from './track.js';

export interface HistoryLine {
  ref: string;
  morning: string;
  text: string;
}

export interface HandoverItem {
  id: string;
  text: string;
  priority: Priority;
  state: State;
  refs: string[];
  rooms: string[];
  action: string | null;
  flags: Flag[];
  history: HistoryLine[];
}

export interface DecidedItem {
  item: HandoverItem;
  reason: PriorityDecision['reason'];
  openedOn: string;
}

interface Thread {
  progress: Progress;
  tracks: Track[];
}

const unique = <T>(values: T[]) => [...new Set(values)];

function joinTracks(tracks: { track: Track; progress: Progress }[]): Thread[] {
  const threads = new Map<string, Thread>();
  const numbers = new Map<Fact, number>();
  const numberOf = (fact: Fact) => {
    if (!numbers.has(fact)) numbers.set(fact, numbers.size);
    return numbers.get(fact);
  };
  for (const { track, progress } of tracks) {
    const shown = currentFacts(progress).map(numberOf);
    const key = [track.matter, progress.state, progress.isOpen, ...shown].join('|');
    const thread = threads.get(key);
    if (!thread) {
      threads.set(key, { progress, tracks: [track] });
      continue;
    }
    thread.tracks.push(track);
    thread.progress = {
      ...thread.progress,
      openedOn: [thread.progress.openedOn, progress.openedOn].sort()[0],
      reopenedAfter: thread.progress.reopenedAfter ?? progress.reopenedAfter,
      openReports: [...thread.progress.openReports, ...progress.openReports],
      unconfirmedClose: thread.progress.unconfirmedClose ?? progress.unconfirmedClose,
    };
  }
  return [...threads.values()];
}

function currentFacts({ isOpen, openReports, latest }: Progress): Fact[] {
  return isOpen ? openReports.flatMap(({ current }) => current) : [latest];
}

function buildItem(
  { progress, tracks }: Thread,
  night: Night,
  unfinishedStays: UnfinishedStay[],
): DecidedItem {
  const rooms = tracks.flatMap(({ room }) => room ?? []);
  const facts = unique(tracks.flatMap((track) => track.facts))
    .filter(({ entry }) => entry.morning <= night.morning)
    .sort((a, b) => compareEntries(a.entry, b.entry));
  const openFacts = progress.openReports.map((report) => report.facts);
  const related = unfinishedStays
    .filter(({ checkIn }) => openFacts.flat().includes(checkIn))
    .map(({ earlier }) => earlier);
  const shown = unique(currentFacts(progress));
  const summary = unique(shown.map((fact) => fact.summary)).join(' ');
  const actions = unique(shown.flatMap(({ action }) => action ?? []));

  const flags = collectFlags(progress, tracks, night, unfinishedStays);
  const isDue = isDueOn(lastDatedFacts(openFacts, tracks, night), night);
  const { priority, reason } = decidePriority(progress, isDue);

  const item: HandoverItem = {
    id: `${tracks[0].matter}-${rooms.join('-') || progress.latest.entry.id}`,
    text: rooms.length > 0 ? `${roomLabel(rooms)}: ${summary}` : summary,
    priority,
    state: progress.state,
    refs: unique([...facts, ...related].map(({ entry }) => entry.id)),
    rooms,
    action: progress.isOpen && actions.length > 0 ? actions.join(' ') : null,
    flags,
    history: toHistory([...facts, ...related]),
  };
  return { item, reason, openedOn: progress.openedOn };
}

function toHistory(facts: Fact[]): HistoryLine[] {
  return [...facts]
    .sort((a, b) => compareEntries(a.entry, b.entry))
    .map(({ entry, summary }) => ({ ref: entry.id, morning: entry.morning, text: summary }));
}

function compareItems(a: DecidedItem, b: DecidedItem): number {
  return (
    PRIORITIES.indexOf(a.item.priority) - PRIORITIES.indexOf(b.item.priority) ||
    STATES.indexOf(a.item.state) - STATES.indexOf(b.item.state) ||
    a.openedOn.localeCompare(b.openedOn) ||
    a.item.id.localeCompare(b.item.id)
  );
}

function withUniqueIds(decided: DecidedItem[]): DecidedItem[] {
  const counts = new Map<string, number>();
  return decided.map((found) => {
    const { id } = found.item;
    const count = (counts.get(id) ?? 0) + 1;
    counts.set(id, count);
    return count === 1 ? found : { ...found, item: { ...found.item, id: `${id}-${count}` } };
  });
}

export function buildItems(
  facts: Fact[],
  night: Night,
): { decided: DecidedItem[]; closedEarlier: Entry[] } {
  const tracks = buildTracks(facts);
  const isOpenOn = (track: Track, morning: string) =>
    progressOf(track, morning).some(({ isOpen }) => isOpen);
  const unfinishedStays = findUnfinishedStays(tracks, isOpenOn);
  const forcedOpen = new Set(unfinishedStays.map(({ checkIn }) => checkIn));

  const shown = tracks.flatMap((track) =>
    progressOf(track, night.morning, forcedOpen).map((progress) => ({
      track: isStay(track) ? track : { ...track, facts: progress.facts },
      progress,
    })),
  );
  const decided = withUniqueIds(
    joinTracks(shown)
      .map((thread) => buildItem(thread, night, unfinishedStays))
      .sort(compareItems),
  );

  const cited = new Set(decided.flatMap(({ item }) => item.refs));
  const closedEarlier = unique(facts.map(({ entry }) => entry)).filter(({ id }) => !cited.has(id));
  return { decided, closedEarlier };
}
