import { render, screen } from '@testing-library/react';
import { sampleHandover } from '../../test/handover';
import { HandoverCard } from './HandoverCard';

const { items, sources } = sampleHandover;
const deposit = items.find(({ id }) => id === 'deposit-309')!;

describe('HandoverCard', () => {
  it('shows the state, the next step and every flag without opening anything', () => {
    render(<HandoverCard item={deposit} sources={sources} />);
    expect(screen.getByText('Still open')).toBeVisible();
    expect(screen.getByText(deposit.text)).toBeVisible();
    expect(screen.getByText('Next:').parentElement).toHaveTextContent(deposit.action!);
    for (const { message } of deposit.flags) expect(screen.getByText(message)).toBeVisible();
  });

  it('leaves out an empty next step and flags', () => {
    render(<HandoverCard item={{ ...deposit, action: null, flags: [] }} sources={sources} />);
    expect(screen.queryByText('Next:')).not.toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Check before acting' })).not.toBeInTheDocument();
  });
});
