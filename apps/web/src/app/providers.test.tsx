import { useQueryClient } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { Providers } from './providers';

function Probe() {
  return <p>{useQueryClient() ? 'ready' : 'missing'}</p>;
}

describe('Providers', () => {
  it('gives components a query client', () => {
    render(
      <Providers>
        <Probe />
      </Providers>,
    );
    expect(screen.getByText('ready')).toBeInTheDocument();
  });
});
