import { act, renderHook } from '@testing-library/react';
import { fetchHandover } from '@/lib/api';
import type { NightInput } from '@/lib/types';
import { sampleHandover } from '../../test/handover';
import { useHandover } from './useHandover';

vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  fetchHandover: vi.fn(),
}));

const fetchMock = vi.mocked(fetchHandover);
const input = {} as NightInput;

describe('useHandover', () => {
  it('moves from idle to done', async () => {
    fetchMock.mockResolvedValue(sampleHandover);
    const { result } = renderHook(() => useHandover(input));
    expect(result.current.status).toEqual({ name: 'idle' });
    await act(() => result.current.load('2026-05-30'));
    expect(result.current.status).toEqual({ name: 'done', handover: sampleHandover });
  });

  it('hides the details of an unexpected error', async () => {
    fetchMock.mockRejectedValue(new Error('internal detail'));
    const { result } = renderHook(() => useHandover(input));
    await act(() => result.current.load('2026-05-30'));
    expect(result.current.status).toEqual({
      name: 'failed',
      message: 'Something went wrong while loading the handover.',
    });
  });

  it('cancels the request when the page closes', () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const { result, unmount } = renderHook(() => useHandover(input));
    act(() => void result.current.load('2026-05-30'));
    unmount();
    expect(fetchMock.mock.lastCall?.[2]?.aborted).toBe(true);
  });
});
