import type { HandoverItem, Source } from '@/lib/types';
import { Evidence } from './Evidence';

interface Props {
  item: HandoverItem;
  sources: Record<string, Source>;
}

export function ItemBody({ item, sources }: Props) {
  return (
    <>
      <p className="item-text">{item.text}</p>
      {item.action && (
        <p className="next-step">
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
      <Evidence item={item} sources={sources} />
    </>
  );
}
