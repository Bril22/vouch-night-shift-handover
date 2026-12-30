'use client';

import { useState } from 'react';
import { countStates, searchItems } from '@/lib/filters';
import { PRIORITY_LABELS, STATE_LABELS } from '@/lib/labels';
import type { Handover, HandoverItem, ItemState, Priority } from '@/lib/types';
import { ActNow } from './ActNow';
import { ItemTable } from './ItemTable';
import { OmittedList } from './OmittedList';
import { type Tab, Tabs, focusTab } from './ui/Tabs';

const PRIORITIES = Object.keys(PRIORITY_LABELS) as Priority[];

function tabsFor(items: HandoverItem[]): Tab<Priority>[] {
  return PRIORITIES.map((id) => ({
    id,
    label: PRIORITY_LABELS[id],
    count: items.filter(({ priority }) => priority === id).length,
  }));
}

function describeStates(items: HandoverItem[]): string {
  return (Object.entries(countStates(items)) as [ItemState, number][])
    .filter(([, count]) => count > 0)
    .map(([state, count]) => `${count} ${STATE_LABELS[state].toLowerCase()}`)
    .join(' · ');
}

export function HandoverReport({ handover }: { handover: Handover }) {
  const { items, sources, warnings, omitted, requestId } = handover;
  const [tab, setTab] = useState<Priority | 'omitted'>('act');
  const [search, setSearch] = useState('');

  const openTab = (id: Priority) => {
    setTab(id);
    focusTab(id);
  };

  const inTab = items.filter(({ priority }) => priority === tab);
  const foundElsewhere = search
    ? tabsFor(searchItems(items, sources, search)).filter(
        ({ id, count }) => id !== tab && count > 0,
      )
    : [];

  return (
    <article>
      {warnings.length > 0 && (
        <ul className="notice" aria-label="Warnings">
          {warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}
      {items.length === 0 ? (
        <>
          <p>There is nothing to show. This is not an all clear.</p>
          {omitted.length > 0 && <OmittedList omitted={omitted} />}
        </>
      ) : (
        <>
          <p className="muted overview">{describeStates(items)}</p>
          <Tabs
            label="Handover"
            tabs={[...tabsFor(items), { id: 'omitted', label: 'Not shown', count: omitted.length }]}
            selected={tab}
            onSelect={setTab}
          >
            {tab === 'act' && <ActNow items={inTab} sources={sources} />}
            {tab === 'omitted' && <OmittedList omitted={omitted} />}
            {(tab === 'pending' || tab === 'fyi') && (
              <ItemTable
                key={tab}
                items={inTab}
                sources={sources}
                search={search}
                foundElsewhere={foundElsewhere}
                onSearch={setSearch}
                onOpenTab={openTab}
              />
            )}
          </Tabs>
        </>
      )}
      <p className="muted request">Request {requestId}</p>
    </article>
  );
}
