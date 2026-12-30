import { makeFact, nightOf, proseNight } from '../../../test/builders.js';
import type { Fact } from './fact.js';
import { buildItems } from './items.js';

const items = (facts: Fact[], morning = '2026-05-30') =>
  buildItems(facts, { morning, offset: '+08:00' }).decided.map(({ item }) => item);

describe('buildItems', () => {
  it('shows the latest fact and keeps the whole history as evidence', () => {
    const [item] = items([
      makeFact({
        entry: nightOf('2026-05-28'),
        summary: 'Aircon broken.',
        action: 'Call a vendor.',
      }),
      makeFact({
        entry: nightOf('2026-05-29'),
        summary: 'Part ordered.',
        action: 'Chase the part.',
      }),
    ]);
    expect(item).toMatchObject({
      id: 'room_fault-501',
      text: 'Room 501: Part ordered.',
      action: 'Chase the part.',
      state: 'still_open',
      refs: ['evt_2026-05-28', 'evt_2026-05-29'],
    });
    expect(item.history.map(({ text }) => text)).toEqual(['Aircon broken.', 'Part ordered.']);
  });

  it('joins rooms that share their latest entry, and splits them again when one is done', () => {
    const passport = (morning: string, rooms: string[], status = 'unresolved') =>
      makeFact({
        topic: 'immigration_reporting',
        rooms,
        entry: nightOf(morning, { status, room: null }),
      });
    const facts = [passport('2026-05-27', ['501']), passport('2026-05-28', ['501', '502'])];
    expect(items(facts, '2026-05-29').map(({ rooms }) => rooms)).toEqual([['501', '502']]);

    const later = items([...facts, passport('2026-05-29', ['501'], 'resolved')], '2026-05-29');
    expect(later.map(({ rooms, state }) => [rooms, state])).toEqual([
      [['502'], 'still_open'],
      [['501'], 'newly_resolved'],
    ]);
  });

  it('separates a carried-over room from a new one in the same entry', () => {
    const facts = [
      makeFact({ rooms: ['501'], entry: nightOf('2026-05-29') }),
      makeFact({ rooms: ['501', '502'], entry: nightOf('2026-05-30') }),
    ];
    expect(items(facts).map(({ rooms, state }) => [rooms, state])).toEqual([
      [['502'], 'new_tonight'],
      [['501'], 'still_open'],
    ]);
  });

  it('gives no action for a closed matter', () => {
    const [item] = items([
      makeFact({ action: 'Call a vendor.', effect: 'info', entry: { status: 'resolved' } }),
    ]);
    expect(item).toMatchObject({ priority: 'fyi', action: null });
  });

  it('cites the earlier entry when a check-in conflicts with it', () => {
    const [, checkIn] = items(
      [
        makeFact({ topic: 'deposit', entry: nightOf('2026-05-27') }),
        makeFact({
          topic: 'check_in',
          effect: 'info',
          rooms: ['501'],
          entry: proseNight('2026-05-28'),
        }),
      ],
      '2026-05-28',
    ).sort((a, b) => a.refs.length - b.refs.length);
    expect(checkIn).toMatchObject({
      priority: 'pending',
      refs: ['log_2026-05-28', 'evt_2026-05-27'],
    });
  });

  it('sorts by priority, and reports what it left out', () => {
    const facts = [
      makeFact({ entry: { id: 'fyi', room: '1', status: 'resolved' }, effect: 'info' }),
      makeFact({ entry: { id: 'pending', room: '2' } }),
      makeFact({ entry: { id: 'act', room: '3' }, topic: 'water_leak' }),
      makeFact({ entry: nightOf('2026-05-27', { status: 'resolved', room: '4' }) }),
    ];
    const { decided, closedEarlier } = buildItems(facts, {
      morning: '2026-05-30',
      offset: '+08:00',
    });
    expect(decided.map(({ item }) => item.refs[0])).toEqual(['act', 'pending', 'fyi']);
    expect(closedEarlier.map(({ id }) => id)).toEqual(['evt_2026-05-27']);
  });
});
