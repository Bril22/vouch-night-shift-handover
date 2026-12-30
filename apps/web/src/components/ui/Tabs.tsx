'use client';

import type { KeyboardEvent, ReactNode } from 'react';
import { moveIndex } from '@/lib/keys';

const STEPS = { ArrowLeft: -1, ArrowRight: 1 };

const tabId = (id: string) => `tab-${id}`;

export function focusTab(id: string) {
  document.getElementById(tabId(id))?.focus();
}

export interface Tab<T extends string> {
  id: T;
  label: string;
  count: number;
}

interface Props<T extends string> {
  label: string;
  tabs: Tab<T>[];
  selected: T;
  onSelect: (id: T) => void;
  children: ReactNode;
}

export function Tabs<T extends string>({ label, tabs, selected, onSelect, children }: Props<T>) {
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const index = tabs.findIndex((tab) => tab.id === selected);
    const next = moveIndex(event, index, tabs.length, STEPS);
    if (next === null) return;
    event.preventDefault();
    onSelect(tabs[next].id);
    focusTab(tabs[next].id);
  };

  return (
    <>
      <div role="tablist" aria-label={label} className="tabs" onKeyDown={onKeyDown}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={tabId(tab.id)}
            className={`tab tab-${tab.id}`}
            aria-selected={tab.id === selected}
            aria-controls="tab-panel"
            tabIndex={tab.id === selected ? 0 : -1}
            onClick={() => onSelect(tab.id)}
          >
            <span>{tab.label}</span> <strong>{tab.count}</strong>
          </button>
        ))}
      </div>
      <div role="tabpanel" id="tab-panel" aria-labelledby={tabId(selected)} tabIndex={0}>
        {children}
      </div>
    </>
  );
}
