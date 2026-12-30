import { readFileSync } from 'node:fs';
import type { HandoverRequestDto } from '../src/handover/dto/handover-request.dto.js';

const read = (name: string) =>
  readFileSync(new URL(`../../../data/${name}`, import.meta.url), 'utf8');

export function sampleRequest(morningDate: string): HandoverRequestDto {
  const { hotel, events } = JSON.parse(read('events.json')) as Pick<
    HandoverRequestDto,
    'hotel' | 'events'
  >;
  return { hotel, events, proseText: read('night-logs.md'), morningDate };
}
