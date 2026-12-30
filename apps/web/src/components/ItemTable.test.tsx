import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { sampleHandover } from '../../test/handover';
import { ItemTable } from './ItemTable';

const { items, sources } = sampleHandover;
const pending = items.filter(({ priority }) => priority === 'pending');
const rows = () => screen.getAllByRole('row').length - 1;
const onOpenTab = vi.fn();

function Table() {
  const [search, setSearch] = useState('');
  return (
    <ItemTable
      items={pending}
      sources={sources}
      search={search}
      foundElsewhere={search ? [{ id: 'act', label: 'Act now', count: 1 }] : []}
      onSearch={setSearch}
      onOpenTab={onOpenTab}
    />
  );
}

describe('ItemTable', () => {
  beforeEach(() => {
    render(<Table />);
  });

  it('pages through the items', async () => {
    expect(rows()).toBe(6);
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
    expect(rows()).toBe(4);
  });

  it('filters by status and starts again at the first page', async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.click(screen.getByRole('button', { name: 'New tonight 2' }));
    expect(rows()).toBe(2);
    expect(screen.getByText('2 of 10 match here.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'All 10' }));
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();
  });

  it('searches, and offers a way back when nothing fits', async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.type(screen.getByLabelText('Search'), 'r');
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();
    await userEvent.clear(screen.getByLabelText('Search'));
    await userEvent.type(screen.getByLabelText('Search'), '312');
    expect(rows()).toBe(1);
    expect(screen.getByText(/1 of 10 match here/)).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Search'), 'zzz');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(rows()).toBe(6);
    expect(screen.getByLabelText('Search')).toHaveFocus();
  });

  it('points to matches in another tab', async () => {
    expect(screen.queryByText(/Also found in/)).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Search'), '309');
    await userEvent.click(screen.getByRole('button', { name: 'Act now (1)' }));
    expect(onOpenTab).toHaveBeenCalledWith('act');
  });
});

it('says so when there are no items', () => {
  render(
    <ItemTable
      items={[]}
      sources={{}}
      search=""
      foundElsewhere={[]}
      onSearch={vi.fn()}
      onOpenTab={vi.fn()}
    />,
  );
  expect(screen.getByText('Nothing in these logs belongs here.')).toBeInTheDocument();
});
