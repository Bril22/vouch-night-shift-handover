import { render, screen } from '@testing-library/react';
import { HandoverSkeleton } from './HandoverSkeleton';

describe('HandoverSkeleton', () => {
  it('says what is happening and hides the placeholders from screen readers', () => {
    const { container } = render(<HandoverSkeleton />);
    expect(screen.getByRole('status')).toHaveTextContent('Reading the night logs');
    expect(container.querySelector('.skeleton')?.closest('[aria-hidden="true"]')).not.toBeNull();
  });
});
