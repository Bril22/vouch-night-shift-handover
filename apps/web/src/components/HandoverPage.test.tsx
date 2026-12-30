import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HandoverRequestError, fetchHandover } from '@/lib/api';
import type { Handover, NightInput } from '@/lib/types';
import { sampleHandover } from '../../test/handover';
import { HandoverPage } from './HandoverPage';

vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  fetchHandover: vi.fn(),
}));

const fetchMock = vi.mocked(fetchHandover);
const input: NightInput = {
  hotel: { id: 'h1', name: 'Test Hotel', timezone: '+08:00' },
  events: [],
  proseText: '',
};
const renderPage = () =>
  render(<HandoverPage input={input} mornings={['2026-05-30', '2026-05-29']} />);

describe('HandoverPage', () => {
  beforeEach(() => {
    fetchMock.mockReset();
  });

  it('loads the latest morning on request', async () => {
    fetchMock.mockResolvedValue(sampleHandover);
    renderPage();
    expect(fetchMock).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Show handover' }));
    expect(await screen.findByText('Act now (5)')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(input, '2026-05-30', expect.any(AbortSignal));
  });

  it('shows a failure and recovers with a retry', async () => {
    fetchMock.mockRejectedValueOnce(new HandoverRequestError('Try again later.', 'r1'));
    fetchMock.mockResolvedValueOnce(sampleHandover);
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Show handover' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Try again later.');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Act now (5)')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('cancels the earlier request when another morning is chosen', async () => {
    const answers: ((handover: Handover) => void)[] = [];
    fetchMock.mockImplementation(() => new Promise((resolve) => answers.push(resolve)));
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Show handover' }));
    expect(screen.getByRole('status')).toHaveTextContent('Reading the night logs');

    await userEvent.selectOptions(screen.getByLabelText('Handover for'), '2026-05-29');
    expect(fetchMock.mock.calls[0][2]?.aborted).toBe(true);
    answers[1]({ ...sampleHandover, morningDate: '2026-05-29' });
    answers[0](sampleHandover);
    expect(await screen.findByRole('heading', { level: 2 })).toHaveTextContent('29 May 2026');
  });
});
