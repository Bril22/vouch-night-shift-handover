import {
  addDays,
  daysBetween,
  formatDay,
  isCalendarDate,
  isTimestamp,
  isUtcOffset,
  offsetToMs,
  weekdayOf,
} from './calendar.js';

describe('isCalendarDate', () => {
  it.each(['2026-05-30', '2028-02-29'])('accepts %s', (value) => {
    expect(isCalendarDate(value)).toBe(true);
  });

  it.each(['2026-02-30', '2027-02-29', '2026-13-01', '30-05-2026', '2026-5-3', '', 20260530, null])(
    'rejects %s',
    (value) => {
      expect(isCalendarDate(value)).toBe(false);
    },
  );
});

describe('isTimestamp', () => {
  it.each(['2026-05-30T00:45:00+08:00', '2026-05-29T16:45Z', '2026-05-29T16:45:00.250Z'])(
    'accepts %s',
    (value) => {
      expect(isTimestamp(value)).toBe(true);
    },
  );

  it.each([
    '2026-05-30T00:45:00',
    '2026-02-30T00:45:00+08:00',
    '2026-05-30T24:00:00+08:00',
    '2026-05-30T00:45:00+99:00',
    '2026-05-30',
    'yesterday',
    1780000000,
  ])('rejects %s', (value) => {
    expect(isTimestamp(value)).toBe(false);
  });
});

describe('isUtcOffset', () => {
  it('accepts offsets up to 14 hours', () => {
    expect(isUtcOffset('+08:00')).toBe(true);
    expect(isUtcOffset('-03:30')).toBe(true);
    expect(isUtcOffset('+15:00')).toBe(false);
    expect(isUtcOffset('Asia/Singapore')).toBe(false);
  });
});

describe('offsetToMs', () => {
  it('keeps the sign', () => {
    expect(offsetToMs('+08:00')).toBe(8 * 3_600_000);
    expect(offsetToMs('-03:30')).toBe(-3.5 * 3_600_000);
  });
});

describe('date arithmetic', () => {
  it('crosses month ends', () => {
    expect(addDays('2026-05-31', 1)).toBe('2026-06-01');
    expect(addDays('2026-06-01', -1)).toBe('2026-05-31');
    expect(daysBetween('2026-05-28', '2026-06-01')).toBe(4);
  });

  it('knows the weekday and formats the day', () => {
    expect(weekdayOf('2026-05-30')).toBe(6);
    expect(formatDay('2026-05-30')).toBe('30 May');
  });
});
