import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { sampleHandover } from '../../test/handover';
import { OtherMatters } from './OtherMatters';

const { items, sources } = sampleHandover;
const others = items.filter(({ priority }) => priority !== 'act');
const rows = () => screen.getAllByRole('row').length - 1;

describe('OtherMatters', () => {
  beforeEach(() => {
    render(<OtherMatters items={others} sources={sources} />);
  });

  it('pages through the matters', async () => {
    expect(rows()).toBe(6);
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Page 3 of 3')).toBeInTheDocument();
    expect(rows()).toBe(3);
  });

  it('filters by priority and status, and starts again at the first page', async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.selectOptions(screen.getByLabelText('Priority'), 'Pending');
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Status'), 'New tonight');
    expect(rows()).toBe(2);
  });

  it('searches, and offers a way back when nothing fits', async () => {
    await userEvent.type(screen.getByLabelText('Search'), '312');
    expect(rows()).toBe(1);
    await userEvent.type(screen.getByLabelText('Search'), 'zzz');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(rows()).toBe(6);
  });
});
