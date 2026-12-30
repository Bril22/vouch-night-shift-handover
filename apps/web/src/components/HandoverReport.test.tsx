import { render, screen } from '@testing-library/react';
import { sampleHandover } from '../../test/handover';
import { HandoverReport } from './HandoverReport';

describe('HandoverReport', () => {
  it('puts what needs action first and collapses the rest', () => {
    render(<HandoverReport handover={sampleHandover} />);
    expect(screen.getByText('5 to act on, 10 pending, 5 for information')).toBeInTheDocument();
    const titles = screen.getAllByText(/^(Act now|Pending|FYI) \(/).map((node) => node.textContent);
    expect(titles).toEqual(['Act now (5)', 'Pending (10)', 'FYI (5)']);
    expect(screen.getByText('FYI (5)').closest('details')).not.toHaveAttribute('open');
  });

  it('lists what was left out and why', () => {
    render(<HandoverReport handover={sampleHandover} />);
    expect(screen.getByText(/evt_0001: routine, closed on an earlier night/)).toBeInTheDocument();
  });

  it('never presents an empty handover as all clear', () => {
    const warnings = ['No input received; verify the feed.'];
    render(<HandoverReport handover={{ ...sampleHandover, items: [], omitted: [], warnings }} />);
    expect(screen.getByText(warnings[0])).toBeInTheDocument();
    expect(screen.getByText(/not an all clear/)).toBeInTheDocument();
  });
});
