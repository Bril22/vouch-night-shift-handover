import { makeEntry, makeFact, nightOf, proseNight } from '../../../test/builders.js';
import type { Fact } from './fact.js';
import { splitMatters } from './matters.js';

type Change = Partial<Omit<Fact, 'entry'>> & { guest?: string };

const NIGHTS = ['2026-05-27', '2026-05-28', '2026-05-29', '2026-05-30'];
let count = 0;
const report = (night: number, subject: string, { guest, ...change }: Change = {}) =>
  makeFact({
    summary: `The ${subject} needs attention.`,
    subject,
    ...change,
    entry: nightOf(NIGHTS[night], { id: `evt_${(count += 1)}`, guest: guest ?? null }),
  });
const finish = (night: number, subject: string, { guest, ...change }: Change = {}) =>
  makeFact({
    summary: `The ${subject} is done.`,
    subject,
    effect: 'resolves',
    rooms: ['501'],
    ...change,
    entry: nightOf(NIGHTS[night], {
      id: `evt_${(count += 1)}`,
      status: 'resolved',
      guest: guest ?? null,
      timestamp: `${NIGHTS[night]}T05:00:00+08:00`,
    }),
  });

const split = (...facts: Fact[]) => splitMatters(facts, new Set());
const outline = (...facts: Fact[]) =>
  split(...facts).map(({ facts: [first], openedOn, closedOn, unconfirmedClose }) => ({
    subject: first.subject,
    openedOn,
    closedOn,
    isDoubtful: unconfirmedClose !== null,
  }));

describe('splitMatters', () => {
  it('gives every problem in a room its own dates', () => {
    expect(outline(report(1, 'aircon'), report(3, 'TV'), finish(3, 'aircon'))).toEqual([
      { subject: 'aircon', openedOn: NIGHTS[1], closedOn: NIGHTS[3], isDoubtful: false },
      { subject: 'TV', openedOn: NIGHTS[3], closedOn: null, isDoubtful: false },
    ]);
  });

  it.each([
    ['basin', 'laundry bill', 'charge'],
    ['toilet', 'TV remote', 'room_fault'],
    ['wheelchair', 'towels', 'guest_request'],
  ] as const)('does not close "%s" on news about "%s"', (open, done, topic) => {
    const [matter] = outline(report(1, open, { topic }), finish(3, done, { topic }));
    expect(matter).toMatchObject({ subject: open, closedOn: null, isDoubtful: true });
  });

  it('keeps a repeated report in one matter, and closes both with one fix', () => {
    const facts = [report(1, 'aircon'), report(2, 'air conditioner')];
    const [matter, ...rest] = split(...facts);
    expect(rest).toEqual([]);
    expect(matter.reports.flatMap(({ current }) => current)).toEqual(facts);
    expect(outline(...facts, finish(3, 'aircon'))).toEqual([
      { subject: 'aircon', openedOn: NIGHTS[1], closedOn: NIGHTS[3], isDoubtful: false },
    ]);
  });

  it('closes only the report that fits best', () => {
    const flood = report(1, 'toilet');
    const seat = report(2, 'toilet seat');
    const [matter] = split(flood, seat, finish(3, 'toilet seat'));
    expect(matter.closedOn).toBeNull();
    expect(matter.reports.map(({ isClosed }) => isClosed)).toEqual([false, true]);
  });

  it('adds an update without a subject to the only open problem', () => {
    const aircon = report(1, 'aircon');
    const update = report(2, '', { effect: 'continues' });
    const [matter, ...rest] = split(aircon, update);
    expect(rest).toEqual([]);
    expect(matter.reports[0].current).toEqual([aircon, update]);
    expect(split(aircon, update, finish(3, 'aircon'))[0].closedOn).toBe(NIGHTS[3]);
    expect(split(aircon, report(1, 'TV'), update)).toHaveLength(3);
  });

  it('closes nothing when a finish could belong to several guests', () => {
    const deposit = { topic: 'deposit' } as const;
    const open = [
      report(1, '', { ...deposit, guest: 'Ana' }),
      report(1, '', { ...deposit, guest: 'Ben' }),
    ];
    const closed = (guest?: string) =>
      outline(...open, finish(3, '', { ...deposit, guest })).map(({ closedOn }) => closedOn);
    expect(closed()).toEqual([null, null]);
    expect(closed('Ben')).toEqual([null, NIGHTS[3]]);
  });

  describe('a fix written inside an entry that stays open', () => {
    const aside = (subject: string, change: Change = {}) => ({
      ...finish(3, subject, change),
      entry: makeEntry(nightOf(NIGHTS[3], { id: 'evt_both', status: 'unresolved' })),
      status: null,
    });

    it('closes the same broken thing, and nothing else', () => {
      const [aircon, tv] = split(report(1, 'aircon'), report(1, 'TV'), aside('aircon'));
      expect(aircon.closedOn).toBe(NIGHTS[3]);
      expect(tv.closedOn).toBeNull();
    });

    it.each(['water_leak', 'deposit', 'immigration_reporting', 'locked_belongings'] as const)(
      'only casts doubt on an open "%s" matter',
      (topic) => {
        const [matter] = outline(report(1, 'pipe', { topic }), aside('pipe', { topic }));
        expect(matter).toMatchObject({ closedOn: null, isDoubtful: true });
      },
    );

    it.each(['aircon', 'mattress'])('leaves the "%s" problem in its own entry alone', (subject) => {
      const fix = aside('aircon');
      const problem = { ...fix, subject, effect: 'opens', status: 'unresolved' } as const;
      expect(outline(problem, fix)).toEqual([
        { subject, openedOn: NIGHTS[3], closedOn: null, isDoubtful: false },
        { subject: 'aircon', openedOn: null, closedOn: null, isDoubtful: false },
      ]);
    });
  });

  it('closes a problem that a resolved entry reports and fixes', () => {
    const entry = nightOf(NIGHTS[3], { id: 'evt_done', status: 'resolved' });
    const [matter] = split(makeFact({ entry, effect: 'opens' }), makeFact({ entry }));
    expect(matter.closedOn).toBe(NIGHTS[3]);
  });

  it('says a problem came back only when it is the same problem', () => {
    const settled = [report(0, 'aircon'), finish(1, 'aircon')];
    expect(split(...settled, report(3, 'TV')).map((matter) => matter.reopenedAfter)).toEqual([
      null,
      null,
    ]);
    const [again, ...rest] = split(...settled, report(3, 'aircon'));
    expect(rest).toEqual([]);
    expect(again).toMatchObject({ reopenedAfter: NIGHTS[1], openedOn: NIGHTS[3], closedOn: null });
    expect(again.facts).toHaveLength(3);
  });

  it('keeps routine news apart from open problems', () => {
    const news = makeFact({ subject: 'pillow', effect: 'info', entry: proseNight(NIGHTS[3]) });
    expect(outline(report(1, 'aircon'), news)).toEqual([
      expect.objectContaining({ subject: 'aircon', isDoubtful: false }),
      expect.objectContaining({ subject: 'pillow', openedOn: null }),
    ]);
  });
});
