import { render, screen } from '@testing-library/react';
import { sampleHandover } from '../../test/handover';
import { HandoverReport } from './HandoverReport';

describe('HandoverReport', () => {
  it('puts what needs action before everything else', () => {
    render(<HandoverReport handover={sampleHandover} />);
    const titles = screen.getAllByRole('heading', { level: 2 }).map((node) => node.textContent);
    expect(titles).toEqual(['Act now', 'Pending and FYI']);
  });

  it('lists what was left out, why, and its text', () => {
    render(<HandoverReport handover={sampleHandover} />);
    expect(screen.getByText(/evt_0001: routine, closed on an earlier night/)).toBeInTheDocument();
    expect(screen.getByText(/Late check-in, smooth. Keycard issued/)).toBeInTheDocument();
  });

  it('never presents an empty handover as all clear', () => {
    const warnings = ['No input received; verify the feed.'];
    render(<HandoverReport handover={{ ...sampleHandover, items: [], omitted: [], warnings }} />);
    expect(screen.getByText(warnings[0])).toBeInTheDocument();
    expect(screen.getByText(/not an all clear/)).toBeInTheDocument();
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });
});
