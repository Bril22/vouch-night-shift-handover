import { formatLocalTime, isAfterMidnight, missingNights, morningOf, shiftEnd } from './shift.js';

const SG = '+08:00';

describe('morningOf', () => {
  it('puts both sides of midnight in the same shift', () => {
    expect(morningOf('2026-05-29T23:40:00+08:00', SG)).toBe('2026-05-30');
    expect(morningOf('2026-05-30T00:45:00+08:00', SG)).toBe('2026-05-30');
  });

  it('includes 07:00 and excludes one second later', () => {
    expect(morningOf('2026-05-30T07:00:00+08:00', SG)).toBe('2026-05-30');
    expect(morningOf('2026-05-30T07:00:01+08:00', SG)).toBe('2026-05-31');
  });

  it('uses the hotel timezone, not the offset the event was written in', () => {
    expect(morningOf('2026-05-29T23:30:00Z', SG)).toBe('2026-05-31');
    expect(morningOf('2026-05-29T22:30:00Z', SG)).toBe('2026-05-30');
    expect(morningOf('2026-05-30T09:00:00Z', '-03:30')).toBe('2026-05-30');
  });
});

describe('isAfterMidnight', () => {
  it('is true only for the early hours of the shift', () => {
    expect(isAfterMidnight('2026-05-30T00:45:00+08:00', SG)).toBe(true);
    expect(isAfterMidnight('2026-05-29T23:40:00+08:00', SG)).toBe(false);
  });
});

describe('shiftEnd', () => {
  it('is 07:00 at the hotel', () => {
    expect(new Date(shiftEnd('2026-05-30', SG)).toISOString()).toBe('2026-05-29T23:00:00.000Z');
  });
});

describe('formatLocalTime', () => {
  it('shows the time at the hotel, whatever offset was written', () => {
    expect(formatLocalTime('2026-05-29T16:45:00Z', SG)).toBe('2026-05-30 00:45');
  });
});

describe('missingNights', () => {
  it('groups the nights without entries, including the latest one', () => {
    expect(missingNights(['2026-05-29', '2026-05-26'], '2026-05-30')).toEqual([
      { from: '2026-05-27', to: '2026-05-28' },
      { from: '2026-05-30', to: '2026-05-30' },
    ]);
  });

  it('keeps one gap for an entry with a wrong year', () => {
    expect(missingNights(['2016-05-30', '2026-05-30'], '2026-05-30')).toHaveLength(1);
  });

  it('returns nothing when there is no history to compare with', () => {
    expect(missingNights([], '2026-05-30')).toEqual([]);
  });
});
