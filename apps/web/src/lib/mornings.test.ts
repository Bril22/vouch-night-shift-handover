import { formatMorning, listMornings } from './mornings';
import type { HotelEvent } from './types';

const at = (timestamp: string) => ({ timestamp }) as HotelEvent;

describe('listMornings', () => {
  it('lists every morning, latest first, including nights without events', () => {
    const events = [at('2026-05-27T23:30:00+08:00'), at('2026-05-30T05:15:00+08:00')];
    expect(listMornings(events, '+08:00')).toEqual(['2026-05-30', '2026-05-29', '2026-05-28']);
  });

  it('ends the shift at 07:00 at the hotel', () => {
    expect(listMornings([at('2026-05-30T07:00:00+08:00')], '+08:00')).toEqual(['2026-05-30']);
    expect(listMornings([at('2026-05-30T07:00:01+08:00')], '+08:00')).toEqual(['2026-05-31']);
    expect(listMornings([at('2026-05-30T10:30:00Z')], '-03:30')).toEqual(['2026-05-30']);
  });

  it('has nothing to list without events', () => {
    expect(listMornings([], '+08:00')).toEqual([]);
  });
});

describe('formatMorning', () => {
  it('names the weekday', () => {
    expect(formatMorning('2026-05-30')).toMatch(/^Sat,? 30 May 2026$/);
  });
});
