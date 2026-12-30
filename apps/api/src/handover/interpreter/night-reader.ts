import type { Entry } from '../domain/entry.js';
import type { NightReading } from '../domain/fact.js';

export abstract class NightReader {
  abstract read(entries: Entry[]): Promise<NightReading>;
}

export class GenerationFailedError extends Error {
  constructor(
    readonly reason: string,
    options?: ErrorOptions,
  ) {
    super(`The night logs could not be read: ${reason}`, options);
    this.name = 'GenerationFailedError';
  }
}
