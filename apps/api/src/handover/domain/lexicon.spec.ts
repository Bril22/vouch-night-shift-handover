import {
  containsToken,
  hasHan,
  isKnownNumber,
  knownNumbers,
  knownWords,
  normalize,
  numbersIn,
} from './lexicon.js';

describe('normalize', () => {
  it('evens out quotes, full-width digits and spaces', () => {
    expect(normalize(' guest’s “safe”\n２０８ ')).toBe(`guest's "safe" 208`);
  });
});

describe('hasHan', () => {
  it('recognises Chinese text', () => {
    expect([hasHan('房'), hasHan('room')]).toEqual([true, false]);
  });
});

describe('numbersIn', () => {
  it('finds times, amounts and room numbers', () => {
    expect(numbersIn('SGD 1,200 at 02:30 in 12A')).toEqual(['1,200', '02:30', '12']);
    expect(numbersIn('none')).toEqual([]);
  });
});

describe('knownNumbers and isKnownNumber', () => {
  const isKnown = (number: string, source: string) => isKnownNumber(number, knownNumbers(source));

  it.each([
    ['1200', 'SGD 1,200'],
    ['1,200', 'SGD 1200'],
    ['306', 'rooms 305,306,307'],
    ['305,306', 'rooms 305, 306'],
    ['2', 'second floor'],
    ['2', '凌晨两点'],
    ['25', '二十五个客人'],
    ['102', '一百零二'],
    ['305', '三零五房'],
    ['1', '一两天'],
  ])('accepts %s from "%s"', (number, source) => {
    expect(isKnown(number, source)).toBe(true);
  });

  it('rejects a number the source does not have', () => {
    expect(isKnown('1300', 'SGD 1,200')).toBe(false);
    expect(isKnown('306', 'room 3060')).toBe(false);
  });
});

describe('knownWords', () => {
  it('knows weekdays and months in full, from short or Chinese forms', () => {
    expect(knownWords('Sat, 3 Sep')).toEqual(new Set(['sat', '3', 'sep', 'saturday', 'september']));
    expect(knownWords('WiFi信号, 维修周六来')).toEqual(new Set(['wifi', 'saturday']));
  });
});

describe('containsToken', () => {
  it('matches whole room names only', () => {
    expect(containsToken('12A aircon dead', '12a')).toBe(true);
    expect(containsToken('208房', '208')).toBe(true);
    expect(containsToken('rm208 and R209, room210', '208')).toBe(true);
    expect(containsToken('rm208 and R209, room210', '209')).toBe(true);
    expect(containsToken('floor208', '208')).toBe(false);
    expect(containsToken('room 2080', '208')).toBe(false);
    expect(containsToken('room 208', '')).toBe(false);
  });
});
