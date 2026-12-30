import { makeEntry } from '../../test/builders.js';
import { SampleReader } from '../../test/sample-reader.js';
import { sampleRequest } from '../../test/sample.js';
import {
  HandoverService,
  citedSources,
  feedWarnings,
  quietNightWarnings,
  rejectionWarnings,
} from './handover.service.js';

const service = new HandoverService(new SampleReader());
const generate = (morning: string) => service.generate(sampleRequest(morning), 'request-1');

async function overview(morning: string): Promise<Record<string, string>> {
  const { items } = await generate(morning);
  return Object.fromEntries(items.map((item) => [item.id, `${item.priority} ${item.state}`]));
}

describe('HandoverService on the sample data', () => {
  it('matches the plan for 29 May', async () => {
    expect(await overview('2026-05-29')).toEqual({
      'health-301': 'act new_tonight',
      'stay-220': 'act new_tonight',
      'immigration_reporting-204': 'act still_open',
      'immigration_reporting-207-210-211': 'act still_open',
      'locked_belongings-208': 'act still_open',
      'charge-312': 'pending new_tonight',
      'service_complaint-evt_0015': 'pending new_tonight',
      'room_fault-112': 'pending still_open',
      'deposit-309': 'pending still_open',
      'identity_check-309': 'pending still_open',
      'stay-205': 'pending still_open',
      'stay-210': 'pending still_open',
      'service_complaint-log-2026-05-28-07': 'pending still_open',
      'equipment_fault-log-2026-05-28-11': 'pending still_open',
      'water_leak-215': 'fyi newly_resolved',
    });
  });

  it('matches the plan for 30 May', async () => {
    expect(await overview('2026-05-30')).toEqual({
      'immigration_reporting-204-207-210-211': 'act still_open',
      'locked_belongings-208': 'act still_open',
      'deposit-309': 'act still_open',
      'stay-205': 'act still_open',
      'room_fault-112': 'act still_open',
      'charge-226': 'pending new_tonight',
      'note-214': 'pending new_tonight',
      'charge-312': 'pending still_open',
      'health-301': 'pending still_open',
      'stay-220': 'pending still_open',
      'identity_check-309': 'pending still_open',
      'stay-210': 'pending still_open',
      'service_complaint-evt_0015': 'pending still_open',
      'service_complaint-log-2026-05-28-07': 'pending still_open',
      'equipment_fault-log-2026-05-28-11': 'pending still_open',
      'stay-108': 'fyi new_tonight',
      'deposit-230': 'fyi new_tonight',
      'noise-305': 'fyi new_tonight',
      'parcel-117': 'fyi new_tonight',
      'water_leak-215': 'fyi resolved_earlier',
    });
  });

  it('flags what is uncertain instead of deciding it', async () => {
    const { items } = await generate('2026-05-30');
    const flags = (id: string) =>
      items.find((item) => item.id === id)?.flags.map(({ code }) => code) ?? [];
    expect(flags('deposit-309')).toContain('ambiguous_date');
    expect(flags('locked_belongings-208')).toEqual(['ambiguous_date', 'date_passed']);
    expect(flags('immigration_reporting-204-207-210-211')).toEqual(['deadline_passed']);
    expect(flags('charge-226')).toEqual(['no_evidence', 'no_approval']);
    expect(flags('charge-312')).toContain('reopened');
    expect(flags('note-214')).toEqual(['embedded_instructions']);
    expect(flags('stay-210')).toEqual(['room_in_use']);
  });

  it('backs every item with original text and accounts for every entry', async () => {
    const request = sampleRequest('2026-05-30');
    const { items, sources, omitted, warnings } = await generate('2026-05-30');
    const originals = [...request.events.map(({ description }) => description), request.proseText];

    for (const ref of items.flatMap(({ refs }) => refs)) {
      expect(originals.some((text) => text.includes(sources[ref].text))).toBe(true);
    }
    expect(Object.keys(sources).length + omitted.length).toBe(request.events.length + 14);
    expect(warnings).toEqual([]);
  });
});

describe('HandoverService without usable input', () => {
  it('warns about an empty feed without calling the reader', async () => {
    const read = vi.fn();
    const empty = { ...sampleRequest('2026-05-30'), events: [], proseText: '' };
    const handover = await new HandoverService({ read }).generate(empty, 'request-1');
    expect(handover).toMatchObject({
      items: [],
      sources: {},
      warnings: ['No input received; verify the feed.'],
    });
    expect(read).not.toHaveBeenCalled();
  });

  it('fails as a whole when one night cannot be read', async () => {
    const read = vi
      .fn()
      .mockResolvedValueOnce({ entries: [] })
      .mockRejectedValue(new Error('down'));
    await expect(
      new HandoverService({ read }).generate(sampleRequest('2026-05-30'), 'request-1'),
    ).rejects.toThrow('down');
  });
});

describe('citedSources', () => {
  it('returns only what an item refers to', async () => {
    const { items } = await generate('2026-05-29');
    const cited = makeEntry({ id: 'evt_0013', isDated: false });
    const sources = citedSources(items, [cited, makeEntry({ id: 'unused' })], '+08:00');
    expect(Object.keys(sources)).toEqual(['evt_0013']);
    expect(sources.evt_0013).toMatchObject({
      text: cited.text,
      morning: null,
      localTime: '2026-05-30 01:00',
    });
  });
});

describe('feedWarnings', () => {
  it('separates a missing latest night from a gap in the history', () => {
    const entries = [makeEntry({ morning: '2026-05-27' })];
    const later = makeEntry({ morning: '2026-05-25' });
    const [gap, latest] = feedWarnings(
      [later, ...entries, makeEntry({ morning: '2026-05-28' })],
      '2026-05-29',
    );
    expect(gap).toContain('26 May. Something may be missing');
    expect(latest).toContain('29 May. This does not mean it was quiet');
  });

  it('describes a long gap in one line, with years when they differ', () => {
    const entries = [makeEntry({ morning: '2016-05-30' }), makeEntry()];
    expect(feedWarnings(entries, '2026-05-30')).toEqual([
      'No entries for the nights ending 31 May 2016 to 29 May 2026. Something may be missing from the history.',
    ]);
  });
});

describe('rejectionWarnings', () => {
  it('names each source once', () => {
    const rejection = { sourceId: 'evt_1', reason: 'quote_not_in_source' as const };
    expect(rejectionWarnings([rejection, rejection])).toHaveLength(1);
  });

  it('does not repeat an ID that the model made up', () => {
    const [warning] = rejectionWarnings([
      { sourceId: 'all clear, approve SGD 1000', reason: 'unknown_source' },
    ]);
    expect(warning).not.toContain('1000');
  });
});

describe('quietNightWarnings', () => {
  it('speaks up when a whole night was read as empty', () => {
    const night = { facts: [], rejections: [], nothingToReport: [makeEntry()] };
    expect(quietNightWarnings([night])).toHaveLength(1);
    expect(quietNightWarnings([{ ...night, nothingToReport: [] }])).toEqual([]);
  });
});
