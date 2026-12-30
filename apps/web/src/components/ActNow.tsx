import type { HandoverItem, Source } from '@/lib/types';
import { Evidence } from './Evidence';
import { ItemBody } from './ItemBody';
import { StateBadge } from './StateBadge';

interface Props {
  items: HandoverItem[];
  sources: Record<string, Source>;
}

export function ActNow({ items, sources }: Props) {
  if (items.length === 0) return <p>Nothing in these logs needs action first.</p>;
  return (
    <ul>
      {items.map((item) => (
        <li key={item.id} className="card card-act">
          <div className="card-head">
            <StateBadge state={item.state} />
            <Evidence item={item} sources={sources} />
          </div>
          <ItemBody item={item} />
        </li>
      ))}
    </ul>
  );
}
