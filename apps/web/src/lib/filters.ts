import type { HandoverItem, ItemState, Priority, Source } from './types';

export interface ItemFilter {
  search: string;
  priority: Priority | 'all';
  state: ItemState | 'all';
}

export interface PageOf<T> {
  rows: T[];
  page: number;
  pageCount: number;
}

export const NO_FILTER: ItemFilter = { search: '', priority: 'all', state: 'all' };

export function filterItems(
  items: HandoverItem[],
  sources: Record<string, Source>,
  { search, priority, state }: ItemFilter,
): HandoverItem[] {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  return items.filter((item) => {
    if (priority !== 'all' && item.priority !== priority) return false;
    if (state !== 'all' && item.state !== state) return false;
    const text = searchableText(item, sources);
    return words.every((word) => text.includes(word));
  });
}

function searchableText(item: HandoverItem, sources: Record<string, Source>): string {
  const notes = item.refs.flatMap((ref) => [ref, sources[ref]?.guest, sources[ref]?.text]);
  return [item.text, item.action, ...notes].filter(Boolean).join(' ').toLowerCase();
}

export function paginate<T>(rows: T[], page: number, size: number): PageOf<T> {
  const pageCount = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(Math.max(1, page), pageCount);
  return { rows: rows.slice((current - 1) * size, current * size), page: current, pageCount };
}

export function countStates(items: HandoverItem[]): Record<ItemState, number> {
  const counts = { new_tonight: 0, still_open: 0, newly_resolved: 0, resolved_earlier: 0 };
  for (const { state } of items) counts[state] += 1;
  return counts;
}
