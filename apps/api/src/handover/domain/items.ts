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
import { type Priority, type PriorityDecision, decidePriority } from './priority.js';
import { type Progress, type State, progressOf } from './progress.js';
import {
  type Track,
  type UnfinishedStay,
  buildTracks,
  compareEntries,
  findUnfinishedStays,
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

const PRIORITY_ORDER: Priority[] = ['act', 'pending', 'fyi'];
const STATE_ORDER: State[] = ['new_tonight', 'newly_resolved', 'still_open', 'resolved_earlier'];

const unique = <T>(values: T[]) => [...new Set(values)];

function joinTracks(tracks: { track: Track; progress: Progress }[]): Thread[] {
  const threads = new Map<string, Thread>();
  for (const { track, progress } of tracks) {
    const shown = currentFacts(progress).map(({ entry }) => entry.id);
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
      openMatters: [...thread.progress.openMatters, ...progress.openMatters],
      unconfirmedClose: thread.progress.unconfirmedClose ?? progress.unconfirmedClose,
    };
  }
  return [...threads.values()];
}

function currentFacts({ isOpen, openMatters, latest }: Progress): Fact[] {
  return isOpen ? openMatters.flatMap((facts) => facts.at(-1) ?? []) : [latest];
}

function buildItem(
  { progress, tracks }: Thread,
  night: Night,
  unfinishedStays: UnfinishedStay[],
): DecidedItem {
  const rooms = tracks.flatMap(({ room }) => room ?? []);
  const facts = unique(tracks.flatMap((track) => track.facts)).filter(
    ({ entry }) => entry.morning <= night.morning,
  );
  const related = unfinishedStays
    .filter(({ checkIn }) => progress.openMatters.flat().includes(checkIn))
    .map(({ earlier }) => earlier);
  const shownEntries = new Set(currentFacts(progress).map(({ entry }) => entry));
  const shown = facts.filter(({ entry }) => shownEntries.has(entry));
  const summary = unique(shown.map((fact) => fact.summary)).join(' ');
  const actions = unique(shown.flatMap(({ action }) => action ?? []));

  const flags = collectFlags(progress, tracks, night, unfinishedStays);
  const isDue = isDueOn(lastDatedFacts(progress.openMatters, tracks, night), night);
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
    PRIORITY_ORDER.indexOf(a.item.priority) - PRIORITY_ORDER.indexOf(b.item.priority) ||
    STATE_ORDER.indexOf(a.item.state) - STATE_ORDER.indexOf(b.item.state) ||
    a.openedOn.localeCompare(b.openedOn) ||
    a.item.id.localeCompare(b.item.id)
  );
}

export function buildItems(
  facts: Fact[],
  night: Night,
): { decided: DecidedItem[]; closedEarlier: Entry[] } {
  const tracks = buildTracks(facts);
  const isOpenOn = (track: Track, morning: string) => progressOf(track, morning)?.isOpen ?? false;
  const unfinishedStays = findUnfinishedStays(tracks, isOpenOn);
  const forcedOpen = new Set(unfinishedStays.map(({ checkIn }) => checkIn));

  const shown = tracks.flatMap((track) => {
    const progress = progressOf(track, night.morning, forcedOpen);
    return progress ? [{ track, progress }] : [];
  });
  const decided = joinTracks(shown)
    .map((thread) => buildItem(thread, night, unfinishedStays))
    .sort(compareItems);

  const cited = new Set(decided.flatMap(({ item }) => item.refs));
  const closedEarlier = unique(facts.map(({ entry }) => entry)).filter(({ id }) => !cited.has(id));
  return { decided, closedEarlier };
}
