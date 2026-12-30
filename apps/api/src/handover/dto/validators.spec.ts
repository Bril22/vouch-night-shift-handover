import { validateSync } from 'class-validator';
import { IsCalendarDate, IsTimestamp, IsUtcOffset } from './validators.js';

class Sample {
  @IsCalendarDate()
  date: unknown = '2026-05-30';

  @IsTimestamp()
  timestamp: unknown = '2026-05-30T00:45:00+08:00';

  @IsUtcOffset()
  offset: unknown = '+08:00';
}

const failing = (change: Partial<Sample>) =>
  validateSync(Object.assign(new Sample(), change)).map(({ property }) => property);

describe('date and time validators', () => {
  it('accept real values', () => {
    expect(failing({})).toEqual([]);
  });

  it('reject what only looks right', () => {
    expect(failing({ date: '2026-02-30' })).toEqual(['date']);
    expect(failing({ timestamp: '2026-05-30T00:45:00' })).toEqual(['timestamp']);
    expect(failing({ offset: 'Asia/Singapore' })).toEqual(['offset']);
    expect(failing({ date: 20260530 })).toEqual(['date']);
  });
});
