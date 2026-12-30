'use client';

import { useState } from 'react';
import { type ItemFilter, NO_FILTER, filterItems, paginate } from '@/lib/filters';
import { PRIORITY_LABELS, STATE_LABELS } from '@/lib/labels';
import type { HandoverItem, ItemState, Source } from '@/lib/types';
import { ItemBody } from './ItemBody';
import { StateBadge } from './StateBadge';
import { Badge } from './ui/Badge';
import { Pagination } from './ui/Pagination';
import { SelectField } from './ui/SelectField';

const PAGE_SIZE = 6;
const PRIORITY_OPTIONS = [
  { value: 'all' as const, label: 'All' },
  { value: 'pending' as const, label: PRIORITY_LABELS.pending },
  { value: 'fyi' as const, label: PRIORITY_LABELS.fyi },
];
const STATE_OPTIONS = [
  { value: 'all' as const, label: 'All' },
  ...(Object.keys(STATE_LABELS) as ItemState[]).map((value) => ({
    value,
    label: STATE_LABELS[value],
  })),
];

interface Props {
  items: HandoverItem[];
  sources: Record<string, Source>;
}

export function OtherMatters({ items, sources }: Props) {
  const [filter, setFilter] = useState<ItemFilter>(NO_FILTER);
  const [page, setPage] = useState(1);

  const change = (next: Partial<ItemFilter>) => {
    setFilter((current) => ({ ...current, ...next }));
    setPage(1);
  };
  const found = filterItems(items, sources, filter);
  const shown = paginate(found, page, PAGE_SIZE);

  return (
    <section aria-labelledby="other-matters">
      <h2 id="other-matters">Pending and FYI</h2>
      <div className="filters">
        <label className="field field-search">
          <span>Search</span>
          <input
            type="search"
            placeholder="Room, guest or word"
            value={filter.search}
            onChange={(event) => change({ search: event.target.value })}
          />
        </label>
        <SelectField
          label="Priority"
          value={filter.priority}
          options={PRIORITY_OPTIONS}
          onChange={(priority) => change({ priority })}
        />
        <SelectField
          label="Status"
          value={filter.state}
          options={STATE_OPTIONS}
          onChange={(state) => change({ state })}
        />
      </div>
      <p className="muted" aria-live="polite">
        {found.length} of {items.length} match. Act now items are never filtered.
      </p>
      {found.length > 0 ? (
        <table>
          <thead>
            <tr>
              <th scope="col">Priority</th>
              <th scope="col">Status</th>
              <th scope="col">What happened</th>
            </tr>
          </thead>
          <tbody>
            {shown.rows.map((item) => (
              <tr key={item.id}>
                <td>
                  <Badge tone={item.priority}>{PRIORITY_LABELS[item.priority]}</Badge>
                </td>
                <td>
                  <StateBadge state={item.state} />
                </td>
                <td>
                  <ItemBody item={item} sources={sources} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <button type="button" onClick={() => change(NO_FILTER)}>
          Clear filters
        </button>
      )}
      <Pagination page={shown.page} pageCount={shown.pageCount} onChange={setPage} />
    </section>
  );
}
