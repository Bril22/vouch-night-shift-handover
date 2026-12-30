import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HandoverRequestError, fetchHandover } from '@/lib/api';
import type { NightInput } from '@/lib/types';
import { sampleHandover } from '../../test/handover';
import { createWrapper } from '../../test/render';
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
const renderPage = (mornings = ['2026-05-30', '2026-05-29']) =>
  render(<HandoverPage input={input} mornings={mornings} />, {
    wrapper: createWrapper(),
  });

async function chooseMorning(name: string) {
  await userEvent.click(screen.getByRole('combobox', { name: 'Morning' }));
  await userEvent.click(screen.getByRole('option', { name }));
}

describe('HandoverPage', () => {
  beforeEach(() => {
    fetchMock.mockReset();
  });

  it('loads the latest morning by itself, with a skeleton while it waits', async () => {
    fetchMock.mockResolvedValue(sampleHandover);
    renderPage();
    expect(screen.getByRole('status')).toHaveTextContent('Reading the night logs');
    expect(await screen.findByRole('tab', { name: /Act now/ })).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(input, '2026-05-30', expect.any(AbortSignal));
  });

  it('shows a failure and recovers with a retry', async () => {
    fetchMock.mockRejectedValueOnce(new HandoverRequestError('Try again later.', 'r1'));
    fetchMock.mockResolvedValueOnce(sampleHandover);
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Try again later.Request r1');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('tab', { name: /Act now/ })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('hides the details of an unexpected error', async () => {
    fetchMock.mockRejectedValue(new Error('internal detail'));
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.queryByText(/internal detail/)).not.toBeInTheDocument();
  });

  it('never shows one morning under the name of another', async () => {
    fetchMock.mockResolvedValueOnce(sampleHandover);
    fetchMock.mockReturnValueOnce(new Promise(() => {}));
    renderPage();
    await screen.findByRole('tab', { name: /Act now/ });
    await chooseMorning('Fri, 29 May 2026');
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Act now/ })).not.toBeInTheDocument();
  });

  it('opens every morning on what needs action, without an old search', async () => {
    fetchMock.mockResolvedValue(sampleHandover);
    renderPage();
    await screen.findByRole('tab', { name: /Act now/ });
    await chooseMorning('Fri, 29 May 2026');
    await userEvent.click(await screen.findByRole('tab', { name: /Pending/ }));
    await userEvent.type(screen.getByLabelText('Search'), '309');
    await chooseMorning('Sat, 30 May 2026');
    expect(screen.getByRole('tab', { selected: true })).toHaveTextContent('Act now');
    await userEvent.click(screen.getByRole('tab', { name: /Pending/ }));
    expect(screen.getByLabelText('Search')).toHaveValue('');
  });

  it('does not look like a quiet night when there are no nights', () => {
    renderPage([]);
    expect(screen.getByText(/not an all clear/)).toBeVisible();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
