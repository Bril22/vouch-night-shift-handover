import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { sampleRequest } from '../../../test/sample.js';
import { HandoverRequestDto } from './handover-request.dto.js';

async function isValid(body: unknown): Promise<boolean> {
  const errors = await validate(plainToInstance(HandoverRequestDto, body) as object);
  return errors.length === 0;
}

const sample = () => sampleRequest('2026-05-30');
const withEvent = (change: object) => {
  const body = sample();
  return { ...body, events: [{ ...body.events[0], ...change }] };
};

describe('HandoverRequestDto', () => {
  it('accepts the sample data and an empty feed', async () => {
    expect(await isValid(sample())).toBe(true);
    expect(await isValid({ ...sample(), events: [], proseText: '' })).toBe(true);
  });

  it.each([
    ['missing hotel', { hotel: undefined }],
    ['hotel as text', { hotel: 'lumen-sg' }],
    ['named timezone', { hotel: { id: 'a', name: 'b', timezone: 'Asia/Singapore' } }],
    ['events as text', { events: 'none' }],
    ['events as an object', { events: {} }],
    ['a null event', { events: [null] }],
    ['prose as a number', { proseText: 5 }],
    ['missing prose', { proseText: undefined }],
    ['an impossible date', { morningDate: '2026-02-30' }],
    ['a date with a time', { morningDate: '2026-05-30T07:00:00+08:00' }],
  ])('rejects %s', async (_name, change) => {
    expect(await isValid({ ...sample(), ...change })).toBe(false);
  });

  it.each([
    ['a room number that is not text', { room: 309 }],
    ['a timestamp without an offset', { timestamp: '2026-05-30T00:45:00' }],
    ['a missing description', { description: undefined }],
    ['a boolean status', { status: true }],
  ])('rejects an event with %s', async (_name, change) => {
    expect(await isValid(withEvent(change))).toBe(false);
  });

  it('allows an event without a room or guest', async () => {
    expect(await isValid(withEvent({ room: null, guest: undefined }))).toBe(true);
  });
});
