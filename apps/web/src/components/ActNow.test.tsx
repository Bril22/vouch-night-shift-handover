import { render, screen } from '@testing-library/react';
import { sampleHandover } from '../../test/handover';
import { ActNow } from './ActNow';

const { items, sources } = sampleHandover;

describe('ActNow', () => {
  it('shows every urgent item at once', () => {
    const urgent = items.filter(({ priority }) => priority === 'act');
    render(<ActNow items={urgent} sources={sources} />);
    for (const { text } of urgent) expect(screen.getByText(text)).toBeVisible();
  });

  it('does not claim that all is well when nothing is urgent', () => {
    render(<ActNow items={[]} sources={sources} />);
    expect(screen.getByText('Nothing in these logs needs action first.')).toBeInTheDocument();
  });
});
