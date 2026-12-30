import { moveIndex } from './keys';

const STEPS = { ArrowUp: -1, ArrowDown: 1 };
const press = (key: string, init: KeyboardEventInit = {}) =>
  new KeyboardEvent('keydown', { key, ...init });

describe('moveIndex', () => {
  it('moves one step and goes around at the ends', () => {
    expect(moveIndex(press('ArrowDown'), 0, 3, STEPS)).toBe(1);
    expect(moveIndex(press('ArrowDown'), 2, 3, STEPS)).toBe(0);
    expect(moveIndex(press('ArrowUp'), 0, 3, STEPS)).toBe(2);
  });

  it('jumps to the first and the last, and ignores other keys', () => {
    expect(moveIndex(press('Home'), 2, 3, STEPS)).toBe(0);
    expect(moveIndex(press('End'), 0, 3, STEPS)).toBe(2);
    expect(moveIndex(press('ArrowLeft'), 1, 3, STEPS)).toBeNull();
  });

  it.each(['altKey', 'ctrlKey', 'metaKey'])('leaves browser shortcuts alone (%s)', (modifier) => {
    expect(moveIndex(press('ArrowDown', { [modifier]: true }), 0, 3, STEPS)).toBeNull();
  });
});
