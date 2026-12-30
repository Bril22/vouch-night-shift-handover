import { countShared, hasSubject, isNamedIn } from './words.js';

describe('countShared', () => {
  it('counts the words two subjects have in common, in any form', () => {
    expect(countShared('toilet seat', 'toilet seats')).toBe(2);
    expect(countShared('no-show', 'no-show charge')).toBe(1);
    expect(countShared('aircon', 'TV remote')).toBe(0);
  });

  it('knows different names for the same thing', () => {
    expect(countShared('aircon', 'air conditioner')).toBe(1);
    expect(countShared('Wi-Fi', 'wifi')).toBe(1);
    expect(countShared('television', 'TV remote')).toBe(1);
  });

  it('ignores words that fit any subject', () => {
    expect(countShared('damage fee', 'laundry fee')).toBe(0);
  });
});

describe('hasSubject', () => {
  it('needs a word that says something', () => {
    expect([hasSubject('aircon'), hasSubject(''), hasSubject('the problem')]).toEqual([
      true,
      false,
      false,
    ]);
  });
});

describe('isNamedIn', () => {
  it('needs every word of the subject in the summary', () => {
    expect(isNamedIn('TV remote', 'The TV remote is missing.')).toBe(true);
    expect(isNamedIn('TV remote', 'The TV is broken.')).toBe(false);
    expect(isNamedIn('', 'The TV is broken.')).toBe(false);
  });
});
