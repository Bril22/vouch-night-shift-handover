import { render, screen } from '@testing-library/react';
import { sampleHandover } from '../../test/handover';
import { ItemBody } from './ItemBody';

const { items, sources } = sampleHandover;
const deposit = items.find(({ id }) => id === 'deposit-309')!;

describe('ItemBody', () => {
  it('shows the text, the next step and every flag without opening anything', () => {
    render(<ItemBody item={deposit} sources={sources} />);
    expect(screen.getByText(deposit.text)).toBeVisible();
    expect(screen.getByText('Next:').parentElement).toHaveTextContent(deposit.action!);
    expect(deposit.flags.length).toBeGreaterThan(0);
    for (const { message } of deposit.flags) expect(screen.getByText(message)).toBeVisible();
  });

  it('leaves out an empty next step and flags', () => {
    render(<ItemBody item={{ ...deposit, action: null, flags: [] }} sources={sources} />);
    expect(screen.queryByText('Next:')).not.toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Check before acting' })).not.toBeInTheDocument();
  });
});
