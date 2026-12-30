import type { HandoverItem, Source } from '@/lib/types';
import { ItemBody } from './ItemBody';
import { StateBadge } from './StateBadge';

interface Props {
  items: HandoverItem[];
  sources: Record<string, Source>;
}

export function ActNow({ items, sources }: Props) {
  return (
    <section aria-labelledby="act-now">
      <h2 id="act-now">Act now</h2>
      {items.length === 0 && <p className="muted">Nothing in these logs needs action first.</p>}
      <ul className="cards">
        {items.map((item) => (
          <li key={item.id} className="card card-act">
            <StateBadge state={item.state} />
            <ItemBody item={item} sources={sources} />
          </li>
        ))}
      </ul>
    </section>
  );
}
