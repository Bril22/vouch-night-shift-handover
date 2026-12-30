import { OMIT_LABELS, PRIORITY_LABELS } from '@/lib/labels';
import { formatMorning } from '@/lib/mornings';
import type { Handover, Priority } from '@/lib/types';
import { HandoverCard } from './HandoverCard';

export function HandoverReport({ handover }: { handover: Handover }) {
  const { items, warnings, omitted, morningDate, requestId } = handover;
  const count = (priority: Priority) => items.filter((item) => item.priority === priority).length;

  return (
    <article>
      <h2>{formatMorning(morningDate)}</h2>
      {warnings.length > 0 && (
        <ul className="warnings" aria-label="Warnings">
          {warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}
      {items.length > 0 ? (
        <p className="summary">
          {count('act')} to act on, {count('pending')} pending, {count('fyi')} for information
        </p>
      ) : (
        <p className="summary">There is nothing to show. This is not an all clear.</p>
      )}
      <PrioritySection handover={handover} priority="act" />
      <PrioritySection handover={handover} priority="pending" />
      <PrioritySection handover={handover} priority="fyi" isCollapsed />
      {omitted.length > 0 && (
        <details className="omitted">
          <summary>{omitted.length} entries not shown</summary>
          <ul>
            {omitted.map(({ sourceId, reason }) => (
              <li key={`${sourceId}-${reason}`}>
                {sourceId}: {OMIT_LABELS[reason]}
              </li>
            ))}
          </ul>
        </details>
      )}
      <p className="request-id">Request {requestId}</p>
    </article>
  );
}

interface SectionProps {
  handover: Handover;
  priority: Priority;
  isCollapsed?: boolean;
}

function PrioritySection({ handover, priority, isCollapsed = false }: SectionProps) {
  const items = handover.items.filter((item) => item.priority === priority);
  if (items.length === 0) return null;

  const title = `${PRIORITY_LABELS[priority]} (${items.length})`;
  const list = (
    <ul className="cards">
      {items.map((item) => (
        <HandoverCard key={item.id} item={item} sources={handover.sources} />
      ))}
    </ul>
  );
  if (isCollapsed) {
    return (
      <details className="section">
        <summary>{title}</summary>
        {list}
      </details>
    );
  }
  return (
    <section className="section">
      <h3>{title}</h3>
      {list}
    </section>
  );
}
