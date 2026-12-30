import { makeFact } from '../../../test/builders.js';
import type { Topic } from './fact.js';
import { decidePriority } from './priority.js';
import type { State } from './progress.js';

const open = (topic: Topic, state: State = 'still_open') => ({
  isOpen: true,
  state,
  latest: makeFact({ topic }),
});

describe('decidePriority', () => {
  it.each(['immigration_reporting', 'water_leak', 'security', 'locked_belongings'] as const)(
    'acts on open %s',
    (topic) => {
      expect(decidePriority(open(topic), false).priority).toBe('act');
    },
  );

  it('acts on an unwell guest on the first morning only', () => {
    expect(decidePriority(open('health', 'new_tonight'), false).priority).toBe('act');
    expect(decidePriority(open('health'), false).priority).toBe('pending');
  });

  it('acts on what is due this morning', () => {
    expect(decidePriority(open('deposit'), true)).toEqual({
      priority: 'act',
      reason: 'due_this_morning',
    });
    expect(decidePriority(open('deposit'), false).priority).toBe('pending');
  });

  it('does not let a note with instructions choose its own priority', () => {
    const latest = makeFact({ topic: 'security', gaps: ['embedded_instructions'] });
    expect(decidePriority({ ...open('security'), latest }, true).priority).toBe('pending');
  });

  it('files closed matters as information', () => {
    const closed = { ...open('water_leak'), isOpen: false };
    expect(decidePriority(closed, true)).toEqual({
      priority: 'fyi',
      reason: 'closed_or_information',
    });
  });
});
