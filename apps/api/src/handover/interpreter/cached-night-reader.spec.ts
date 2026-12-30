import { makeEntry } from '../../../test/builders.js';
import { CachedNightReader } from './cached-night-reader.js';

const reading = { entries: [] };
const night = (id: string) => [makeEntry({ id })];

describe('CachedNightReader', () => {
  it('reads the same night once, even for requests at the same time', async () => {
    const read = vi.fn().mockResolvedValue(reading);
    const reader = new CachedNightReader({ read });
    await Promise.all([reader.read(night('a')), reader.read(night('a'))]);
    await reader.read(night('b'));
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('does not remember a failure', async () => {
    const read = vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValue(reading);
    const reader = new CachedNightReader({ read });
    await expect(reader.read(night('a'))).rejects.toThrow('down');
    await expect(reader.read(night('a'))).resolves.toBe(reading);
  });

  it('forgets the oldest night when it is full', async () => {
    const read = vi.fn().mockResolvedValue(reading);
    const reader = new CachedNightReader({ read }, 1);
    await reader.read(night('a'));
    await reader.read(night('b'));
    await reader.read(night('a'));
    expect(read).toHaveBeenCalledTimes(3);
  });
});
