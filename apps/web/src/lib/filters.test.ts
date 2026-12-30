import { sampleHandover } from '../../test/handover';
import { NO_FILTER, countStates, filterItems, paginate } from './filters';

const { items, sources } = sampleHandover;
const idsFor = (change: Partial<typeof NO_FILTER>) =>
  filterItems(items, sources, { ...NO_FILTER, ...change }).map(({ id }) => id);

describe('filterItems', () => {
  it('shows everything without a filter', () => {
    expect(idsFor({})).toHaveLength(items.length);
  });

  it('finds rooms, guests and words in the original notes', () => {
    expect(idsFor({ search: '309 deposit' })).toEqual(['deposit-309']);
    expect(idsFor({ search: 'SARAH wong' })).toEqual(['room_fault-112']);
    expect(idsFor({ search: '保险箱' })).toEqual(['locked_belongings-208']);
    expect(idsFor({ search: 'no such thing' })).toEqual([]);
  });

  it('combines priority and state', () => {
    expect(idsFor({ priority: 'pending', state: 'new_tonight' })).toEqual([
      'charge-226',
      'note-214',
    ]);
  });
});

describe('paginate', () => {
  it('cuts rows into pages', () => {
    expect(paginate([1, 2, 3, 4, 5], 2, 2)).toEqual({ rows: [3, 4], page: 2, pageCount: 3 });
  });

  it('stays within the pages that exist', () => {
    expect(paginate([1, 2, 3], 9, 2)).toEqual({ rows: [3], page: 2, pageCount: 2 });
    expect(paginate([], 0, 2)).toEqual({ rows: [], page: 1, pageCount: 1 });
  });
});

describe('countStates', () => {
  it('counts every state', () => {
    expect(countStates(items)).toEqual({
      new_tonight: 6,
      still_open: 13,
      newly_resolved: 0,
      resolved_earlier: 1,
    });
  });
});
