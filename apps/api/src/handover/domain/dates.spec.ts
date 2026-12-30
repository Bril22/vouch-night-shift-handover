import { makeEntry } from '../../../test/builders.js';
import { expandDayRanges, findDates, resolveDates } from './dates.js';

const SG = '+08:00';
const datesIn = (text: string) => findDates(text, '2026-05-30').map(({ date }) => date);

describe('findDates', () => {
  it.each([
    ['Night of Wed 27 May → morning Thu 28 May', ['2026-05-27', '2026-05-28']],
    ['Thursday, May 28th, 2026', ['2026-05-28']],
    ['2026-05-28', ['2026-05-28']],
    ['5月27日 夜班 → 5月28日', ['2026-05-27', '2026-05-28']],
    ['room 309, 4 nights, 2am', []],
    ['31 June', []],
    ['Marcus 12, 2 Decor lamps', []],
    ['3 September', ['2026-09-03']],
    ['27 May 23:00 → 28 May 07:00', ['2026-05-27', '2026-05-28']],
    ['30 May 12:00, 30 May 7am', ['2026-05-30', '2026-05-30']],
    ['Night of 28-29 May', ['2026-05-28', '2026-05-29']],
    ['28/29 May 2026', ['2026-05-28', '2026-05-29']],
    ['May 28 – 29', ['2026-05-28', '2026-05-29']],
    ['2026/05/28', ['2026-05-28']],
  ])('reads "%s"', (text, expected) => {
    expect(datesIn(text)).toEqual(expected);
  });

  it('picks the closest year when none is written', () => {
    expect(findDates('31 Dec', '2027-01-02')[0].date).toBe('2026-12-31');
  });

  it('notices a weekday that does not fit the date', () => {
    expect(findDates('Mon 27 May', '2026-05-30')[0].weekdayMatches).toBe(false);
    expect(findDates('Wed 27 May', '2026-05-30')[0].weekdayMatches).toBe(true);
  });
});

describe('expandDayRanges', () => {
  it('writes both days in full, also across a month', () => {
    expect(expandDayRanges('31 - 1 June')).toBe('31 may - 1 June');
    expect(expandDayRanges('5月27-28日')).toBe('5月27日 - 5月28日');
    expect(expandDayRanges('23:00 - 07:00')).toBe('23:00 - 07:00');
  });
});

describe('resolveDates', () => {
  const evening = makeEntry({ morning: '2026-05-30', timestamp: '2026-05-29T23:40:00+08:00' });
  const early = makeEntry({ morning: '2026-05-30', timestamp: '2026-05-30T00:45:00+08:00' });
  const prose = makeEntry({ kind: 'prose', morning: '2026-05-28', timestamp: null });

  it('gives "tomorrow" one reading before midnight', () => {
    expect(resolveDates({ phrase: 'tomorrow', kind: 'tomorrow' }, evening, SG)).toEqual([
      '2026-05-30',
    ]);
  });

  it('gives "tomorrow" two readings after midnight or without a time', () => {
    const mention = { phrase: 'tomorrow', kind: 'tomorrow' } as const;
    expect(resolveDates(mention, early, SG)).toEqual(['2026-05-30', '2026-05-31']);
    expect(resolveDates(mention, prose, SG)).toEqual(['2026-05-28', '2026-05-29']);
  });

  it('finds the next named weekday', () => {
    const resolve = (phrase: string) => resolveDates({ phrase, kind: 'weekday' }, evening, SG);
    expect(resolve('Saturday morning')).toEqual(['2026-05-30']);
    expect(resolve('on Monday')).toEqual(['2026-06-01']);
    expect(resolve('星期天')).toEqual(['2026-05-31']);
    expect(resolve('next shift')).toEqual([]);
  });

  it('reads written dates and clock times', () => {
    expect(resolveDates({ phrase: 'Saturday 30 May', kind: 'calendar_date' }, prose, SG)).toEqual([
      '2026-05-30',
    ]);
    expect(resolveDates({ phrase: '05:30', kind: 'clock_time' }, early, SG)).toEqual([
      '2026-05-30',
    ]);
    expect(resolveDates({ phrase: 'in a few days', kind: 'other' }, early, SG)).toEqual([]);
  });
});
