import { render, screen } from '@testing-library/react';
import { StateBadge } from './StateBadge';

describe('StateBadge', () => {
  it('names the state in plain words', () => {
    render(<StateBadge state="newly_resolved" />);
    expect(screen.getByText('Newly resolved')).toHaveClass('badge-good');
  });
});
