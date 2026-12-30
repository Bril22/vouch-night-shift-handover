import { makeEntry } from '../../../test/builders.js';
import { sampleRequest } from '../../../test/sample.js';
import { ConflictingEventError, collectEntries, groupByNight, toEntry } from './entries.js';

const collectedIds = (morning: string) =>
  collectEntries(sampleRequest(morning)).entries.map(({ id }) => id);

describe('toEntry', () => {
  it('keeps the description untouched and treats a blank room as missing', () => {
    const [event] = sampleRequest('2026-05-30').events;
    expect(toEntry({ ...event, room: ' ', guest: undefined }, '+08:00')).toMatchObject({
      text: event.description,
      morning: '2026-05-26',
      room: null,
      guest: null,
    });
  });
});

describe('collectEntries', () => {
  it('leaves out what happened after 07:00, wherever it is in the file', () => {
    expect(collectedIds('2026-05-29')).not.toContain('evt_0014');
    expect(collectedIds('2026-05-30')).toContain('evt_0014');
    expect(collectEntries(sampleRequest('2026-05-29')).omitted).toContainEqual({
      sourceId: 'evt_0014',
      reason: 'after_cutoff',
      text: null,
    });
  });

  it('gives the same result for any input order', () => {
    const request = sampleRequest('2026-05-30');
    const reversed = { ...request, events: [...request.events].reverse() };
    expect(collectEntries(reversed).entries).toEqual(collectEntries(request).entries);
  });

  it('drops an exact duplicate but refuses two events with one ID', () => {
    const request = sampleRequest('2026-05-30');
    const [event] = request.events;
    const twice = collectEntries({ ...request, events: [event, { ...event }] });
    expect(twice.omitted).toContainEqual({
      sourceId: event.id,
      reason: 'duplicate',
      text: event.description,
    });
    expect(() =>
      collectEntries({ ...request, events: [event, { ...event, description: 'Other' }] }),
    ).toThrow(ConflictingEventError);
  });
});

describe('groupByNight', () => {
  it('keeps each night together', () => {
    const [a, b, c] = ['2026-05-29', '2026-05-30', '2026-05-30'].map((morning, index) =>
      makeEntry({ id: String(index), morning }),
    );
    expect(groupByNight([a, b, c])).toEqual([[a], [b, c]]);
  });
});
