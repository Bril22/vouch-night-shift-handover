'use client';

import { useRef, useState } from 'react';
import { countStates, paginate, searchItems } from '@/lib/filters';
import { STATE_LABELS } from '@/lib/labels';
import type { HandoverItem, ItemState, Priority, Source } from '@/lib/types';
import { Evidence } from './Evidence';
import { ItemBody } from './ItemBody';
import { StateBadge } from './StateBadge';
import { ChipGroup } from './ui/ChipGroup';
import { Pagination } from './ui/Pagination';
import type { Tab } from './ui/Tabs';

const PAGE_SIZE = 6;
const STATES = Object.keys(STATE_LABELS) as ItemState[];

interface Props {
  items: HandoverItem[];
  sources: Record<string, Source>;
  search: string;
  foundElsewhere: Tab<Priority>[];
  onSearch: (search: string) => void;
  onOpenTab: (id: Priority) => void;
}

export function ItemTable(props: Props) {
  const { items, sources, search, foundElsewhere, onSearch, onOpenTab } = props;
  const [state, setState] = useState<ItemState | 'all'>('all');
  const [page, setPage] = useState(1);
  const searchBox = useRef<HTMLInputElement>(null);

  if (items.length === 0) return <p>Nothing in these logs belongs here.</p>;

  const matches = searchItems(items, sources, search);
  const found = matches.filter((item) => state === 'all' || item.state === state);
  const shown = paginate(found, page, PAGE_SIZE);
  const matchCounts = countStates(matches);
  const itemCounts = countStates(items);

  const changeSearch = (next: string) => {
    onSearch(next);
    setPage(1);
  };
  const changeState = (next: ItemState | 'all') => {
    setState(next);
    setPage(1);
  };

  return (
    <>
      <div className="filters">
        <input
          ref={searchBox}
          type="search"
          aria-label="Search"
          placeholder="Search room, guest or word"
          value={search}
          onChange={(event) => changeSearch(event.target.value)}
        />
        <ChipGroup
          label="Status"
          value={state}
          options={[
            { value: 'all', label: 'All', count: matches.length },
            ...STATES.filter((value) => itemCounts[value] > 0).map((value) => ({
              value,
              label: STATE_LABELS[value],
              count: matchCounts[value],
            })),
          ]}
          onChange={changeState}
        />
      </div>
      <p className="muted matches" aria-live="polite">
        {(search || state !== 'all') && `${found.length} of ${items.length} match here.`}
        {foundElsewhere.length > 0 && ' Also found in '}
        {foundElsewhere.map(({ id, label, count }) => (
          <button key={id} type="button" className="link" onClick={() => onOpenTab(id)}>
            {label} ({count})
          </button>
        ))}
      </p>
      {found.length > 0 ? (
        <table>
          <thead>
            <tr>
              <th scope="col">Status</th>
              <th scope="col">What happened</th>
              <th scope="col">Source</th>
            </tr>
          </thead>
          <tbody>
            {shown.rows.map((item) => (
              <tr key={item.id}>
                <td>
                  <StateBadge state={item.state} />
                </td>
                <td>
                  <ItemBody item={item} />
                </td>
                <td>
                  <Evidence item={item} sources={sources} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <button
          type="button"
          onClick={() => {
            changeSearch('');
            changeState('all');
            searchBox.current?.focus();
          }}
        >
          Clear filters
        </button>
      )}
      <Pagination page={shown.page} pageCount={shown.pageCount} onChange={setPage} />
    </>
  );
}
