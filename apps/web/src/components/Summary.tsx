import { countStates } from '@/lib/filters';
import { PRIORITY_LABELS, STATE_LABELS } from '@/lib/labels';
import type { HandoverItem, ItemState, Priority } from '@/lib/types';

const PRIORITIES = Object.keys(PRIORITY_LABELS) as Priority[];

export function Summary({ items }: { items: HandoverItem[] }) {
  const states = Object.entries(countStates(items)) as [ItemState, number][];
  return (
    <>
      <dl className="tiles">
        {PRIORITIES.map((priority) => (
          <div key={priority} className={`tile tile-${priority}`}>
            <dt>{PRIORITY_LABELS[priority]}</dt>
            <dd>{items.filter((item) => item.priority === priority).length}</dd>
          </div>
        ))}
      </dl>
      <p className="muted">
        {states.map(([state, count]) => `${STATE_LABELS[state]}: ${count}`).join(' · ')}
      </p>
    </>
  );
}
