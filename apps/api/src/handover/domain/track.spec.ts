import { makeEntry, makeFact, nightOf, proseNight } from '../../../test/builders.js';
import {
  buildTracks,
  compareEntries,
  findUnfinishedStays,
  hasOtherGuest,
  isClosedStatus,
  isSameGuest,
  signalOf,
} from './track.js';

describe('isClosedStatus', () => {
  it('treats unknown words as open', () => {
    expect(isClosedStatus(' Resolved ')).toBe(true);
    expect(isClosedStatus('pending')).toBe(false);
    expect(isClosedStatus('escalated')).toBe(false);
  });
});

describe('signalOf', () => {
  it('trusts the status of an event over the reading of its text', () => {
    expect(signalOf(makeFact({ effect: 'resolves', entry: { status: 'pending' } }))).toBe('open');
    expect(signalOf(makeFact({ effect: 'opens', entry: { status: 'resolved' } }))).toBe('closed');
  });

  it.each([
    ['opens', 'open'],
    ['continues', 'open'],
    ['assumed_resolved', 'open'],
    ['resolves', 'closed'],
    ['info', 'info'],
  ] as const)('reads free text that "%s" as %s', (effect, signal) => {
    expect(signalOf(makeFact({ effect, entry: proseNight('2026-05-28') }))).toBe(signal);
  });
});

describe('compareEntries', () => {
  it('sorts by night, then time, with untimed notes last', () => {
    const late = makeEntry({ id: 'late', timestamp: '2026-05-30T05:00:00+08:00' });
    const early = makeEntry({ id: 'early', timestamp: '2026-05-29T23:30:00+08:00' });
    const note = makeEntry({ id: 'note', timestamp: null });
    const before = makeEntry({ id: 'before', morning: '2026-05-29', timestamp: null });
    const ids = [note, late, before, early].sort(compareEntries).map(({ id }) => id);
    expect(ids).toEqual(['before', 'early', 'late', 'note']);
  });
});

describe('buildTracks', () => {
  it('joins the same matter in the same room across nights, in time order', () => {
    const second = makeFact({ entry: nightOf('2026-05-29') });
    const first = makeFact({ entry: nightOf('2026-05-28') });
    const tracks = buildTracks([second, first]);
    expect(tracks).toHaveLength(1);
    expect(tracks[0].facts).toEqual([first, second]);
  });

  it('gives every room its own track', () => {
    const tracks = buildTracks([makeFact({ rooms: ['501', '502'] })]);
    expect(tracks.map(({ room }) => room)).toEqual(['501', '502']);
  });

  it('never links by guesswork', () => {
    const noRoom = (id: string) => makeFact({ rooms: [], entry: { id, room: null } });
    expect(buildTracks([noRoom('a'), noRoom('b')])).toHaveLength(2);

    const other = (id: string) => makeFact({ topic: 'other', entry: { id } });
    expect(buildTracks([other('a'), other('b')])).toHaveLength(2);

    expect(buildTracks([makeFact(), makeFact({ topic: 'noise' })])).toHaveLength(2);
  });

  it('links by guest when no room is written', () => {
    const fact = (id: string) =>
      makeFact({ rooms: [], entry: { id, room: null, guest: 'Ana Osei' } });
    expect(buildTracks([fact('a'), fact('b')])).toHaveLength(1);
  });
});

describe('findUnfinishedStays', () => {
  const passport = makeFact({ topic: 'immigration_reporting', entry: nightOf('2026-05-27') });
  const checkIn = makeFact({
    topic: 'check_in',
    entry: nightOf('2026-05-28', { guest: 'New Guest' }),
  });

  it('finds a check-in while an earlier guest matter is open', () => {
    const found = findUnfinishedStays(buildTracks([passport, checkIn]), () => true);
    expect(found).toEqual([{ checkIn, earlier: passport }]);
  });

  it('stays quiet when that matter is closed or belongs to the same guest', () => {
    expect(findUnfinishedStays(buildTracks([passport, checkIn]), () => false)).toEqual([]);
    const same = makeFact({
      topic: 'immigration_reporting',
      entry: nightOf('2026-05-27', { guest: 'New Guest' }),
    });
    expect(findUnfinishedStays(buildTracks([same, checkIn]), () => true)).toEqual([]);
  });

  it('accepts a finished checkout between the two, but not a requested one', () => {
    const checkOut = (status: string) =>
      makeFact({ topic: 'check_out', entry: nightOf('2026-05-27', { id: 'evt_out', status }) });
    const find = (status: string) =>
      findUnfinishedStays(buildTracks([passport, checkOut(status), checkIn]), () => true);
    expect(find('resolved')).toEqual([]);
    expect(find('pending')).toHaveLength(1);
  });
});

describe('guest comparison', () => {
  const ana = makeEntry({ guest: 'Ana' });
  const ben = makeEntry({ guest: 'Ben' });
  const unknown = makeEntry({ guest: null });

  it('claims nothing about an unknown guest', () => {
    expect([isSameGuest(ana, ana), isSameGuest(unknown, unknown)]).toEqual([true, false]);
    expect([hasOtherGuest(ana, ben), hasOtherGuest(ana, unknown)]).toEqual([true, false]);
  });
});
