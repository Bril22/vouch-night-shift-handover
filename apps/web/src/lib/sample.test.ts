import { loadSampleInput } from './sample';

describe('loadSampleInput', () => {
  it('reads both sample files', async () => {
    const input = await loadSampleInput();
    expect(input.hotel.id).toBe('lumen-sg');
    expect(input.events).toHaveLength(26);
    expect(input.proseText).toContain('28 May');
  });
});
