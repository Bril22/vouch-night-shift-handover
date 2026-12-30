import { fetchHandover } from './api';
import type { NightInput } from './types';

const input: NightInput = {
  hotel: { id: 'h1', name: 'Hotel', timezone: '+08:00' },
  events: [],
  proseText: '',
};
const reply = (status: number, body: string) => new Response(body, { status });

describe('fetchHandover', () => {
  const fetchMock = vi.fn();
  beforeEach(() => vi.stubGlobal('fetch', fetchMock));
  afterEach(() => vi.unstubAllGlobals());

  it('sends the input with the chosen morning', async () => {
    fetchMock.mockResolvedValue(reply(200, '{"items":[]}'));
    await expect(fetchHandover(input, '2026-05-30')).resolves.toEqual({ items: [] });
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/handover$/);
    expect(JSON.parse(options.body)).toEqual({ ...input, morningDate: '2026-05-30' });
  });

  it('passes on the message and request ID of a failure', async () => {
    fetchMock.mockResolvedValue(reply(502, '{"requestId":"r1","error":{"message":"Try again."}}'));
    await expect(fetchHandover(input, '2026-05-30')).rejects.toMatchObject({
      message: 'Try again.',
      requestId: 'r1',
    });
  });

  it('explains a failure without a readable body, and a lost connection', async () => {
    fetchMock.mockResolvedValueOnce(reply(504, '<html>'));
    await expect(fetchHandover(input, '2026-05-30')).rejects.toThrow('status 504');
    fetchMock.mockRejectedValueOnce(new TypeError('failed to fetch'));
    await expect(fetchHandover(input, '2026-05-30')).rejects.toThrow('could not be reached');
  });

  it('leaves a cancelled request alone', async () => {
    const controller = new AbortController();
    controller.abort();
    fetchMock.mockRejectedValue(new DOMException('Aborted', 'AbortError'));
    await expect(fetchHandover(input, '2026-05-30', controller.signal)).rejects.toMatchObject({
      name: 'AbortError',
    });
  });
});
