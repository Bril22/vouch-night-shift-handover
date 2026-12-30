import { onlineManager } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { fetchHandover } from '@/lib/api';
import type { NightInput } from '@/lib/types';
import { sampleHandover } from '../../test/handover';
import { createWrapper } from '../../test/render';
import { useHandover } from './useHandover';

vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  fetchHandover: vi.fn(),
}));

const fetchMock = vi.mocked(fetchHandover);
const input = { hotel: { id: 'h1' } } as NightInput;
const renderFor = (morning: string) =>
  renderHook((date: string) => useHandover(input, date), {
    initialProps: morning,
    wrapper: createWrapper(),
  });

describe('useHandover', () => {
  beforeEach(() => {
    fetchMock.mockReset();
  });

  it('asks for each morning once and remembers the answer', async () => {
    fetchMock.mockResolvedValue(sampleHandover);
    const { result, rerender } = renderFor('2026-05-30');
    await waitFor(() => expect(result.current.data).toEqual(sampleHandover));
    rerender('2026-05-29');
    await waitFor(() => expect(result.current.data).toEqual(sampleHandover));
    rerender('2026-05-30');
    expect(result.current.isFetching).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('does not repeat a failed request on its own', async () => {
    fetchMock.mockRejectedValue(new Error('down'));
    const { result } = renderFor('2026-05-30');
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('fails visibly when the browser is offline, instead of waiting in silence', async () => {
    onlineManager.setOnline(false);
    fetchMock.mockRejectedValue(new Error('offline'));
    const { result } = renderFor('2026-05-30');
    await waitFor(() => expect(result.current.isError).toBe(true));
    onlineManager.setOnline(true);
  });

  it('cancels the request when another morning is chosen, and waits for one', () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const { rerender } = renderFor('2026-05-30');
    rerender('');
    expect(fetchMock.mock.calls[0][2]?.aborted).toBe(true);
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});
