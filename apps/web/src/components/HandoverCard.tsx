import { STATE_LABELS } from '@/lib/labels';
import type { HandoverItem, Source } from '@/lib/types';
import { Evidence } from './Evidence';

interface Props {
  item: HandoverItem;
  sources: Record<string, Source>;
}

export function HandoverCard({ item, sources }: Props) {
  return (
    <li className={`card card-${item.priority}`}>
      <span className={`state state-${item.state}`}>{STATE_LABELS[item.state]}</span>
      <p className="card-text">{item.text}</p>
      {item.action && (
        <p className="card-action">
          <strong>Next:</strong> {item.action}
        </p>
      )}
      {item.flags.length > 0 && (
        <ul className="flags" aria-label="Check before acting">
          {item.flags.map(({ message }) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}
      <Evidence refs={item.refs} sources={sources} />
    </li>
  );
}
