import { makeFact, nightOf, proseNight } from '../../../test/builders.js';
import type { Fact } from './fact.js';
import {
  collectFlags,
  dateFlags,
  deadlineFlag,
  isDueOn,
  lastDatedFacts,
  roomLabel,
} from './flags.js';
import { progressOf } from './progress.js';
import { buildTracks } from './track.js';

const nightAt = (morning: string) => ({ morning, offset: '+08:00' });
const tomorrow = makeFact({
  dates: [{ phrase: 'tomorrow', kind: 'tomorrow' }],
  entry: proseNight('2026-05-28'),
  rooms: ['501'],
});

const codes = (facts: Fact[], morning = '2026-05-30') => {
  const tracks = buildTracks(facts);
  const [progress] = progressOf(tracks[0], morning);
  return collectFlags(progress, tracks, nightAt(morning), []).map(({ code }) => code);
};

describe('isDueOn', () => {
  it('is true for each reading of an ambiguous date', () => {
    const due = ['2026-05-27', '2026-05-28', '2026-05-29', '2026-05-30'].map((morning) =>
      isDueOn([tomorrow], nightAt(morning)),
    );
    expect(due).toEqual([false, true, true, false]);
  });
});

describe('lastDatedFacts', () => {
  const dated = (morning: string, phrase: string, topic: Fact['topic'] = 'room_fault') =>
    makeFact({ topic, dates: [{ phrase, kind: 'weekday' }], entry: nightOf(morning) });

  it('uses the newest date, even when a later note has none', () => {
    const first = dated('2026-05-27', 'Saturday');
    const moved = dated('2026-05-28', 'Monday');
    const plain = makeFact({ entry: nightOf('2026-05-29') });
    expect(lastDatedFacts([[first, moved, plain]], [], nightAt('2026-05-30'))).toEqual([moved]);
  });

  it('falls back to the dates of the stay for a room that is in doubt', () => {
    const checkIn = dated('2026-05-27', 'Saturday', 'check_in');
    const doubt = makeFact({ topic: 'occupancy', entry: nightOf('2026-05-28') });
    const tracks = buildTracks([checkIn, doubt]);
    expect(lastDatedFacts([[doubt]], tracks, nightAt('2026-05-30'))).toEqual([checkIn]);
    expect(lastDatedFacts([[makeFact()]], [], nightAt('2026-05-30'))).toEqual([]);
  });
});

describe('dateFlags', () => {
  it('shows both readings, tied to the night the note was written', () => {
    expect(dateFlags(tomorrow, nightAt('2026-05-28'))).toEqual([
      {
        code: 'ambiguous_date',
        message:
          '"tomorrow" was written on the night ending 28 May, so it can mean 28 May or 29 May.',
      },
    ]);
  });

  it('explains a foreign word for tomorrow in English', () => {
    const fact = { ...tomorrow, dates: [{ phrase: '明天一早', kind: 'tomorrow' as const }] };
    expect(dateFlags(fact, nightAt('2026-05-28'))[0].message).toMatch(
      /^"tomorrow" \(明天一早\) was written on the night ending 28 May/,
    );
  });

  it('says when every reading has passed', () => {
    const flags = dateFlags(tomorrow, nightAt('2026-05-30'));
    expect(flags.map(({ code }) => code)).toEqual(['ambiguous_date', 'date_passed']);
  });

  it('has nothing to say without dates', () => {
    expect(dateFlags(makeFact(), nightAt('2026-05-30'))).toEqual([]);
  });
});

describe('deadlineFlag', () => {
  const tracks = buildTracks([
    makeFact({ rooms: ['501'], entry: nightOf('2026-05-27') }),
    makeFact({ rooms: ['501', '502'], deadlineHours: 48, entry: nightOf('2026-05-29') }),
  ]);

  it('names only the rooms that are late', () => {
    expect(deadlineFlag(tracks, nightAt('2026-05-30'))?.message).toBe(
      'The 48-hour deadline has passed for room 501, counted from the first entry about it.',
    );
  });

  it('is silent before the deadline or without one', () => {
    expect(deadlineFlag(tracks, nightAt('2026-05-29'))?.message).toContain('room 501');
    expect(deadlineFlag(tracks, nightAt('2026-05-28'))).toBeNull();
    expect(deadlineFlag(buildTracks([makeFact()]), nightAt('2026-05-30'))).toBeNull();
  });
});

describe('roomLabel', () => {
  it('sorts rooms and removes repeats', () => {
    expect(roomLabel(['1002', '204', '204'])).toBe('Rooms 204, 1002');
    expect(roomLabel(['204'])).toBe('Room 204');
  });
});

describe('collectFlags', () => {
  const event = (change: Partial<Fact>, status = 'pending') =>
    makeFact({ ...change, entry: nightOf('2026-05-30', { status }) });

  it.each([
    ['a gap the reader found', event({ gaps: ['no_approval'] }), 'no_approval'],
    ['an assumed fix', event({ effect: 'assumed_resolved' }), 'assumed_fix'],
    ['a summary that failed its check', event({ isVerified: false }), 'original_text'],
    ['an open status on finished text', event({ effect: 'resolves' }), 'status_mismatch'],
    [
      'a closed status on unfinished text',
      event({ effect: 'opens' }, 'resolved'),
      'status_mismatch',
    ],
    ['a note without a date', makeFact({ entry: { isDated: false } }), 'undated'],
  ])('marks %s', (_name, fact, code) => {
    expect(codes([fact])).toEqual([code]);
  });

  it('marks a guest matter without a room, but not a shared area', () => {
    const place = { rooms: [], entry: { room: null } };
    expect(codes([makeFact({ ...place, topic: 'service_complaint' })])).toEqual(['missing_room']);
    expect(codes([makeFact({ ...place, topic: 'water_leak' })])).toEqual([]);
  });

  it('marks a matter that came back', () => {
    const facts = [
      makeFact({ entry: nightOf('2026-05-27') }),
      makeFact({ effect: 'info', entry: nightOf('2026-05-28', { status: 'resolved' }) }),
      makeFact({ entry: nightOf('2026-05-30') }),
    ];
    expect(codes(facts)).toEqual(['reopened']);
  });

  it('marks a finish that could not be matched', () => {
    const facts = [
      makeFact({ entry: nightOf('2026-05-29') }),
      makeFact({
        summary: 'The TV was replaced.',
        subject: 'TV',
        entry: nightOf('2026-05-30', { status: 'resolved' }),
      }),
    ];
    expect(codes(facts)).toEqual(['maybe_finished']);
  });

  it('marks a check-in to a room with an unfinished guest matter', () => {
    const earlier = makeFact({ topic: 'deposit', entry: nightOf('2026-05-27') });
    const checkIn = makeFact({ topic: 'check_in', entry: nightOf('2026-05-28') });
    const tracks = buildTracks([checkIn]);
    const [progress] = progressOf(tracks[0], '2026-05-28');
    const flags = collectFlags(progress, tracks, nightAt('2026-05-28'), [{ checkIn, earlier }]);
    expect(flags.map(({ code }) => code)).toEqual(['room_in_use']);
  });
});
