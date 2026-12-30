import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { sampleHandover } from '../../test/handover';
import { HandoverReport } from './HandoverReport';

const { items, omitted } = sampleHandover;
const openTab = (name: RegExp) => userEvent.click(screen.getByRole('tab', { name }));

describe('HandoverReport', () => {
  it('opens on what needs action, and counts everything else', () => {
    render(<HandoverReport handover={sampleHandover} />);
    expect(screen.getByRole('tabpanel', { name: 'Act now 5' })).toBeVisible();
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'Act now 5',
      'Pending 10',
      'FYI 5',
      `Not shown ${omitted.length}`,
    ]);
    expect(screen.getByText('6 new tonight · 13 still open · 1 resolved earlier')).toBeVisible();
  });

  it('shows one part at a time', async () => {
    render(<HandoverReport handover={sampleHandover} />);
    const [urgent] = items.filter(({ priority }) => priority === 'act');
    const [news] = items.filter(({ priority }) => priority === 'fyi');
    await openTab(/FYI/);
    expect(screen.getByText(news.text)).toBeVisible();
    expect(screen.queryByText(urgent.text)).not.toBeInTheDocument();
    await openTab(/Not shown/);
    expect(screen.getByRole('heading', { name: /Routine, closed/ })).toBeVisible();
  });

  it('keeps a search between tabs, but never hides what needs action', async () => {
    render(<HandoverReport handover={sampleHandover} />);
    await openTab(/Pending/);
    expect(screen.queryByText(/Also found in/)).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Search'), '309');
    expect(screen.getByText(/Also found in/)).toHaveTextContent(/Also found in Act now \(1\)$/);
    await userEvent.click(screen.getByRole('button', { name: 'Act now (1)' }));
    expect(screen.getByRole('tab', { name: /Act now/ })).toHaveFocus();
    expect(screen.getAllByRole('button', { name: /^Show/ })).toHaveLength(5);
    await openTab(/Pending/);
    expect(screen.getByLabelText('Search')).toHaveValue('309');
  });

  it('starts every tab without the status chosen in another', async () => {
    render(<HandoverReport handover={sampleHandover} />);
    await openTab(/Pending/);
    await userEvent.click(screen.getByRole('button', { name: /^New tonight/ }));
    await openTab(/FYI/);
    expect(screen.getByRole('button', { name: /^All/ })).toHaveAttribute('aria-pressed', 'true');
  });

  it('never presents an empty handover as all clear', () => {
    const warnings = ['No input received; verify the feed.'];
    render(<HandoverReport handover={{ ...sampleHandover, items: [], warnings }} />);
    expect(screen.getByText(warnings[0])).toBeVisible();
    expect(screen.getByText(/not an all clear/)).toBeVisible();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Routine, closed/ })).toBeVisible();
  });
});
