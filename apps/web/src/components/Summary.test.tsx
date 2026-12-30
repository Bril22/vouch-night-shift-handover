import { render, screen } from '@testing-library/react';
import { sampleHandover } from '../../test/handover';
import { Summary } from './Summary';

describe('Summary', () => {
  it('counts priorities and states', () => {
    render(<Summary items={sampleHandover.items} />);
    expect(screen.getByText('Act now').nextSibling).toHaveTextContent('5');
    expect(screen.getByText('Pending').nextSibling).toHaveTextContent('10');
    expect(screen.getByText('FYI').nextSibling).toHaveTextContent('5');
    expect(screen.getByText(/New tonight: 6 · Still open: 13/)).toBeInTheDocument();
  });
});
