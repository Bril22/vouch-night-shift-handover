import { shareSubject } from './words.js';

describe('shareSubject', () => {
  it('matches the thing a sentence is about, in any form', () => {
    expect(shareSubject('Aircon not cooling.', 'The aircon was repaired.')).toBe(true);
    expect(shareSubject('No-show not charged yet.', 'The no-show was charged.')).toBe(true);
    expect(shareSubject('The toilet is blocked.', 'Two toilets were fixed.')).toBe(true);
  });

  it('does not match on words that fit any entry', () => {
    expect(shareSubject('The aircon in the room is broken.', 'The TV in the room is fixed.')).toBe(
      false,
    );
    expect(shareSubject('Minibar charge disputed.', 'The no-show charge was paid.')).toBe(false);
    expect(shareSubject('', 'The aircon was repaired.')).toBe(false);
  });
});
