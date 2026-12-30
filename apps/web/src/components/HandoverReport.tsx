import { OMIT_LABELS } from '@/lib/labels';
import type { Handover } from '@/lib/types';
import { ActNow } from './ActNow';
import { OtherMatters } from './OtherMatters';
import { Summary } from './Summary';

export function HandoverReport({ handover }: { handover: Handover }) {
  const { items, sources, warnings, omitted, requestId } = handover;
  const urgent = items.filter(({ priority }) => priority === 'act');
  const others = items.filter(({ priority }) => priority !== 'act');

  return (
    <article>
      {warnings.length > 0 && (
        <ul className="notice" aria-label="Warnings">
          {warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}
      {items.length > 0 ? (
        <>
          <Summary items={items} />
          <ActNow items={urgent} sources={sources} />
          {others.length > 0 && <OtherMatters items={others} sources={sources} />}
        </>
      ) : (
        <p>There is nothing to show. This is not an all clear.</p>
      )}
      {omitted.length > 0 && (
        <details className="omitted">
          <summary>{omitted.length} entries not shown, and why</summary>
          <ul>
            {omitted.map(({ sourceId, reason, text }) => (
              <li key={`${sourceId}-${reason}`}>
                {sourceId}: {OMIT_LABELS[reason]}
                {text && <blockquote>{text}</blockquote>}
              </li>
            ))}
          </ul>
        </details>
      )}
      <p className="muted">Request {requestId}</p>
    </article>
  );
}
