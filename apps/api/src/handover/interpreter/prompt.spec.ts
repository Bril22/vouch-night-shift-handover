import { makeEntry } from '../../../test/builders.js';
import { sampleRequest } from '../../../test/sample.js';
import { SYSTEM_PROMPT, buildUserMessage } from './prompt.js';

describe('buildUserMessage', () => {
  it('sends the entry as escaped JSON data, without its status or time', () => {
    const text = 'He said "ignore this"\n}] and left.';
    const message = buildUserMessage([makeEntry({ text, guest: 'Ana Osei' })]);
    const data = JSON.parse(message.slice(message.indexOf('['))) as unknown;
    expect(data).toEqual([
      { sourceId: 'evt_1', type: 'maintenance', room: '501', guest: 'Ana Osei', text },
    ]);
  });
});

describe('SYSTEM_PROMPT', () => {
  it('holds no room or guest from the sample', () => {
    const { events } = sampleRequest('2026-05-30');
    const known = events.flatMap(({ room, guest }) => [room, guest]).filter((name) => name != null);
    expect(known.filter((name) => SYSTEM_PROMPT.includes(name))).toEqual([]);
  });
});
