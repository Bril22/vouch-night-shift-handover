import type { Topic } from './fact.js';
import type { Progress } from './progress.js';
import { isInstruction } from './track.js';

export const PRIORITIES = ['act', 'pending', 'fyi'] as const;
export type Priority = (typeof PRIORITIES)[number];

export interface PriorityDecision {
  priority: Priority;
  reason:
    'critical_topic' | 'health_tonight' | 'due_this_morning' | 'open' | 'closed_or_information';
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
): PriorityDecision {
  if (!isOpen) return { priority: 'fyi', reason: 'closed_or_information' };
  if (isInstruction(latest)) return { priority: 'pending', reason: 'open' };
  if (CRITICAL_TOPICS.has(latest.topic)) return { priority: 'act', reason: 'critical_topic' };
  if (latest.topic === 'health' && state === 'new_tonight') {
    return { priority: 'act', reason: 'health_tonight' };
  }
  if (isDue) return { priority: 'act', reason: 'due_this_morning' };
  return { priority: 'pending', reason: 'open' };
}
