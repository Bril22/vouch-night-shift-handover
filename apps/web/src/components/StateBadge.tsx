import { STATE_LABELS } from '@/lib/labels';
import type { ItemState } from '@/lib/types';
import { Badge, type Tone } from './ui/Badge';

const TONES: Record<ItemState, Tone> = {
  new_tonight: 'new',
  still_open: 'fyi',
  newly_resolved: 'good',
  resolved_earlier: 'fyi',
};

export function StateBadge({ state }: { state: ItemState }) {
  return <Badge tone={TONES[state]}>{STATE_LABELS[state]}</Badge>;
}
