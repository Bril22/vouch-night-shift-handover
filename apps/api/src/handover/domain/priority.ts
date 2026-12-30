import type { Topic } from './fact.js';
import type { Flag } from './flags.js';
import type { Progress } from './progress.js';

export type Priority = 'act' | 'pending' | 'fyi';

export interface PriorityDecision {
  priority: Priority;
  reason:
    | 'critical_topic'
    | 'health_tonight'
    | 'due_this_morning'
    | 'open'
    | 'contradictory'
    | 'closed_or_information';
}

const CRITICAL_TOPICS = new Set<Topic>([
  'immigration_reporting',
  'water_leak',
  'security',
  'locked_belongings',
]);

export function decidePriority(
  { isOpen, latest, state }: Pick<Progress, 'isOpen' | 'latest' | 'state'>,
  isDue: boolean,
  flags: Flag[],
): PriorityDecision {
  if (!isOpen) {
    return flags.some(({ code }) => code === 'status_mismatch')
      ? { priority: 'pending', reason: 'contradictory' }
      : { priority: 'fyi', reason: 'closed_or_information' };
  }
  if (CRITICAL_TOPICS.has(latest.topic)) return { priority: 'act', reason: 'critical_topic' };
  if (latest.topic === 'health' && state === 'new_tonight') {
    return { priority: 'act', reason: 'health_tonight' };
  }
  if (isDue) return { priority: 'act', reason: 'due_this_morning' };
  return { priority: 'pending', reason: 'open' };
}
