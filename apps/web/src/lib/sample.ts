import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { NightInput } from './types';

const DATA_FOLDER = path.join(process.cwd(), '..', '..', 'data');

export async function loadSampleInput(): Promise<NightInput> {
  const [events, proseText] = await Promise.all([
    readFile(path.join(DATA_FOLDER, 'events.json'), 'utf8'),
    readFile(path.join(DATA_FOLDER, 'night-logs.md'), 'utf8'),
  ]);
  const { hotel, events: list } = JSON.parse(events) as Omit<NightInput, 'proseText'>;
  return { hotel, events: list, proseText };
}
