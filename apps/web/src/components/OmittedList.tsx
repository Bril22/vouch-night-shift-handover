import { OMIT_LABELS } from '@/lib/labels';
import type { Handover, OmitReason } from '@/lib/types';

const REASONS = Object.keys(OMIT_LABELS) as OmitReason[];

export function OmittedList({ omitted }: Pick<Handover, 'omitted'>) {
  if (omitted.length === 0) return <p>Every entry is in this handover.</p>;
  const reasons = new Set([...REASONS, ...omitted.map(({ reason }) => reason)]);
  return [...reasons].map((reason) => {
    const entries = omitted.filter((entry) => entry.reason === reason);
    if (entries.length === 0) return null;
    return (
      <section key={reason} className="card" aria-labelledby={`omitted-${reason}`}>
        <h2 id={`omitted-${reason}`}>
          {OMIT_LABELS[reason] ?? reason} ({entries.length})
        </h2>
        <ul className="omitted">
          {entries.map(({ sourceId, text }) => (
            <li key={sourceId} className={text ? 'omitted-note' : undefined}>
              <span className="muted">{sourceId}</span>
              {text && <blockquote>{text}</blockquote>}
            </li>
          ))}
        </ul>
      </section>
    );
  });
}
