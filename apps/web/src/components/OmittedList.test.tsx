import { render, screen } from '@testing-library/react';
import type { OmitReason } from '@/lib/types';
import { sampleHandover } from '../../test/handover';
import { OmittedList } from './OmittedList';

describe('OmittedList', () => {
  it('groups what was left out by reason, with its text', () => {
    const { omitted } = sampleHandover;
    render(<OmittedList omitted={omitted} />);
    const routine = omitted.filter(({ reason }) => reason === 'closed_on_earlier_night');
    const name = `Routine, closed on an earlier night (${routine.length})`;
    expect(screen.getByRole('region', { name })).toHaveTextContent('evt_0001');
    expect(screen.getByText(/Late check-in, smooth. Keycard issued/)).toBeVisible();
    expect(screen.getAllByRole('listitem')).toHaveLength(omitted.length);
    expect(screen.queryByRole('heading', { name: /Sent twice/ })).not.toBeInTheDocument();
  });

  it('still lists an entry whose reason it does not know', () => {
    const entry = { ...sampleHandover.omitted[0], reason: 'brand_new' as OmitReason };
    render(<OmittedList omitted={[entry]} />);
    expect(screen.getByRole('region', { name: 'brand_new (1)' })).toBeVisible();
  });

  it('says so when nothing was left out', () => {
    render(<OmittedList omitted={[]} />);
    expect(screen.getByText('Every entry is in this handover.')).toBeInTheDocument();
  });
});
