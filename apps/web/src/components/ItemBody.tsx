import type { HandoverItem } from '@/lib/types';

export function ItemBody({ item: { text, action, flags } }: { item: HandoverItem }) {
  return (
    <>
      <p className="item-text">{text}</p>
      {action && (
        <p className="next-step">
          <strong>Next:</strong> {action}
        </p>
      )}
      {flags.length > 0 && (
        <ul className="flags" aria-label="Check before acting">
          {flags.map(({ message }) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}
    </>
  );
}
