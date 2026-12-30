import { createHash } from 'node:crypto';
import type { Entry } from '../domain/entry.js';
import type { NightReading } from '../domain/fact.js';
import { NightReader } from './night-reader.js';

const MAX_NIGHTS = 500;

export class CachedNightReader extends NightReader {
  private readonly nights = new Map<string, Promise<NightReading>>();

  constructor(
    private readonly reader: NightReader,
    private readonly maxNights = MAX_NIGHTS,
  ) {
    super();
  }

  read(entries: Entry[]): Promise<NightReading> {
    const key = createHash('sha256').update(JSON.stringify(entries)).digest('hex');
    const known = this.nights.get(key);
    if (known) return known;

    const reading = this.reader.read(entries);
    this.nights.set(key, reading);
    reading.catch(() => this.nights.delete(key));
    this.dropOldest();
    return reading;
  }

  private dropOldest(): void {
    const [oldest] = this.nights.keys();
    if (this.nights.size > this.maxNights) this.nights.delete(oldest);
  }
}
