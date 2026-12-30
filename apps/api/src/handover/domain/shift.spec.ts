import { isAfterMidnight, missingMornings, morningOf, shiftEnd } from './shift.js';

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

describe('missingMornings', () => {
  it('lists the nights without entries, including the latest one', () => {
    expect(missingMornings(['2026-05-29', '2026-05-27'], '2026-05-30')).toEqual([
      '2026-05-28',
      '2026-05-30',
    ]);
  });

  it('returns nothing when there is no history to compare with', () => {
    expect(missingMornings([], '2026-05-30')).toEqual([]);
  });
});
