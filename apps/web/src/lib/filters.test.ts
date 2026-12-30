import { sampleHandover } from '../../test/handover';
import { countStates, paginate, searchItems } from './filters';

const { items, sources } = sampleHandover;
const idsFor = (search: string) => searchItems(items, sources, search).map(({ id }) => id);

describe('searchItems', () => {
  it('shows everything without a search', () => {
    expect(idsFor(' ')).toHaveLength(items.length);
  });

  it('finds rooms, guests and words in the original notes', () => {
    expect(idsFor('309 deposit')).toEqual(['deposit-309']);
    expect(idsFor('SARAH wong')).toEqual(['room_fault-112']);
    expect(idsFor('保险箱')).toEqual(['locked_belongings-208']);
    expect(idsFor('no such thing')).toEqual([]);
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
