import { makeEntry, makeReading } from '../../../test/builders.js';
import type { FactReading } from './fact.js';
import { groundNight, isEvidence, isQuoted, unsupportedTerms } from './grounding.js';

const entry = makeEntry({
  text: 'Card declined for SGD 1,200 at 2am.\nMr Osei will pay "tomorrow".',
  room: '501',
});

const read = (change: Partial<FactReading>, source = entry) =>
  groundNight([source], {
    entries: [
      {
        sourceId: source.id,
        facts: [
          makeReading({ quote: 'Card declined', summary: 'The card was declined.', ...change }),
        ],
      },
    ],
  });

describe('isQuoted', () => {
  it('ignores line breaks but not wording', () => {
    expect(isQuoted('at 2am. Mr Osei', entry)).toBe(true);
    expect(isQuoted('at 3am', entry)).toBe(false);
    expect(isQuoted('  ', entry)).toBe(false);
  });
});

describe('isEvidence', () => {
  it('needs more than a letter, unless that is the whole entry', () => {
    expect(isEvidence('e', entry)).toBe(false);
    expect(isEvidence('Card declined', entry)).toBe(true);
    expect(isEvidence('at 2am', entry)).toBe(true);
    expect(isEvidence('Leak.', makeEntry({ text: 'Leak.' }))).toBe(true);
    expect(isEvidence('打不开了', makeEntry({ text: '208 房的保险箱打不开了' }))).toBe(true);
  });
});

describe('unsupportedTerms', () => {
  it('accepts numbers and names from the entry', () => {
    expect(unsupportedTerms('Guest Osei in 501 owes SGD 1200 since 2am.', entry)).toEqual([]);
  });

  it('finds invented numbers and names', () => {
    expect(unsupportedTerms('The card of Daniel was declined for SGD 1300.', entry)).toEqual([
      '1300',
      'Daniel',
    ]);
    expect(unsupportedTerms('Ahmed Khan was drunk.', entry)).toEqual(['Khan']);
    expect(unsupportedTerms('Ahmed was drunk.', entry, ['Ahmed'])).toEqual(['Ahmed']);
    expect(unsupportedTerms('He leaves "tomorrow" Friday.', entry)).toEqual(['Friday']);
  });

  it.each([
    ['208 房的客人打不开保险箱', 'The guest in Room 208 cannot open the safe.'],
    ['维修周六来', 'The repair is on Saturday.'],
    ['305 房电视坏了', 'The TV in 305 is broken.'],
    ['wifi keeps dropping', 'The Wi-Fi keeps dropping.'],
    ['凌晨两点漏水', 'Water leaked at 2am.'],
    ['Guest’s bag, second floor', "The guest's bag is on the 2nd floor."],
    ['Rooms 305,306,307 noisy', 'Rooms 305, 306, 307 are noisy.'],
    ['三零五房马桶堵了', 'Toilet in Room 305 is blocked.'],
    ['couldnt reach vendor', 'Could not reach the vendor. Unable to fix it.'],
  ])('accepts a fair reading of "%s"', (text, summary) => {
    expect(unsupportedTerms(summary, makeEntry({ text, room: null }))).toEqual([]);
  });
});

describe('groundNight', () => {
  it('keeps a supported summary', () => {
    const { facts, rejections } = read({ action: 'Collect SGD 1,200.' });
    expect(rejections).toEqual([]);
    expect(facts[0]).toMatchObject({
      summary: 'The card was declined.',
      isVerified: true,
      action: 'Collect SGD 1,200.',
    });
  });

  it.each([
    ['an invented quote', { quote: 'Card accepted' }, 'quote_not_in_source'],
    ['an invented amount', { summary: 'Owes SGD 999.' }, 'summary_not_supported'],
    ['an empty summary', { summary: ' ' }, 'summary_not_supported'],
  ])('shows the original text for %s', (_name, change, reason) => {
    const { facts, rejections } = read(change);
    expect(facts[0]).toMatchObject({ summary: entry.text, isVerified: false, action: null });
    expect(rejections).toEqual([{ sourceId: entry.id, reason }]);
  });

  it('never lets an unverified fact close a problem', () => {
    expect(read({ quote: 'invented', effect: 'resolves' }).facts[0].effect).toBe('continues');
  });

  it('drops an unsupported action, date and deadline but keeps the fact', () => {
    const { facts, rejections } = read({
      action: 'Call Daniel.',
      dates: [
        { phrase: 'tomorrow', kind: 'tomorrow' },
        { phrase: 'Friday', kind: 'weekday' },
      ],
      deadlineHours: 48,
    });
    expect(facts[0]).toMatchObject({
      isVerified: true,
      action: null,
      dates: [{ phrase: 'tomorrow', kind: 'tomorrow' }],
      deadlineHours: null,
    });
    expect(rejections.map(({ reason }) => reason).sort()).toEqual([
      'action_not_supported',
      'date_not_in_source',
      'deadline_not_in_source',
    ]);
  });

  it('uses the room of the event, and only written rooms for free text', () => {
    const prose = makeEntry({
      kind: 'prose',
      room: null,
      text: 'Card declined in 502, 12A, moved from 503.',
    });
    expect(read({ rooms: ['999'] }).facts[0].rooms).toEqual(['501']);
    expect(read({ rooms: ['502', '12A', '999'] }, prose).facts[0].rooms).toEqual(['502', '12A']);
  });

  it('keeps an entry the model skipped', () => {
    const { facts, rejections } = groundNight([entry], { entries: [] });
    expect(facts[0]).toMatchObject({ summary: entry.text, isVerified: false });
    expect(rejections[0].reason).toBe('entry_not_read');
  });

  it('lets free text, but not an event, have nothing to report', () => {
    const prose = makeEntry({ id: 'log_1', kind: 'prose', text: 'Hi all.', room: null });
    const { facts, nothingToReport } = groundNight([entry, prose], {
      entries: [
        { sourceId: entry.id, facts: [] },
        { sourceId: 'log_1', facts: [] },
      ],
    });
    expect(nothingToReport).toEqual([prose]);
    expect(facts.map((fact) => fact.entry.id)).toEqual([entry.id]);
  });

  it('shows a note with a room number even when the model calls it empty', () => {
    const prose = makeEntry({ kind: 'prose', text: '305 guest collapsed', room: null });
    const { facts, rejections } = groundNight([prose], {
      entries: [{ sourceId: prose.id, facts: [] }],
    });
    expect(facts[0]).toMatchObject({ summary: '305 guest collapsed', isVerified: false });
    expect(rejections[0].reason).toBe('entry_not_read');
  });

  it.each(['Guest collapsed in the lobby, ambulance called', '大堂漏水'])(
    'shows "%s" even when the model calls it empty',
    (text) => {
      const prose = makeEntry({ kind: 'prose', text, room: null });
      const { facts } = groundNight([prose], { entries: [{ sourceId: prose.id, facts: [] }] });
      expect(facts[0]).toMatchObject({ summary: text, isVerified: false });
    },
  );

  it('says so when an event has no description', () => {
    const { facts } = read({}, makeEntry({ text: ' ' }));
    expect(facts[0]).toMatchObject({
      summary: 'This entry has no description.',
      gaps: ['unclear'],
    });
  });

  it('lets an entry with instructions report a new problem, but not change another', () => {
    const facts = (['opens', 'continues', 'resolves'] as const).map((effect) =>
      makeReading({ quote: 'Card declined', effect }),
    );
    const note = makeReading({ quote: 'Card declined', gaps: ['embedded_instructions'] });
    const night = groundNight([entry], {
      entries: [{ sourceId: entry.id, facts: [...facts, note] }],
    });
    expect(night.facts.map(({ gaps }) => gaps)).toEqual([
      [],
      ['embedded_instructions'],
      ['embedded_instructions'],
      ['embedded_instructions'],
    ]);
  });

  it('gives an open status to the unfinished part of an entry, not to a clear fix in it', () => {
    const open = { effect: 'opens' } as const;
    const fixed = { effect: 'resolves' } as const;
    const statusesOf = (status: string, ...facts: Partial<FactReading>[]) =>
      groundNight([{ ...entry, status }], {
        entries: [
          {
            sourceId: entry.id,
            facts: facts.map((fact) => makeReading({ quote: 'Card declined', ...fact })),
          },
        ],
      }).facts.map((fact) => fact.status);

    expect(statusesOf('unresolved', fixed, open)).toEqual([null, 'unresolved']);
    expect(statusesOf('unresolved', fixed)).toEqual(['unresolved']);
    expect(statusesOf('resolved', fixed, open)).toEqual(['resolved', 'resolved']);
    const kept = ['unresolved', 'unresolved'];
    expect(statusesOf('unresolved', { effect: 'info' }, open)).toEqual(kept);
    expect(statusesOf('unresolved', { ...fixed, gaps: ['unverified_claim'] }, open)).toEqual(kept);
    expect(statusesOf('unresolved', fixed, { ...open, quote: 'Invented words' })).toEqual(kept);
  });

  it('keeps a subject only when the checked summary names it', () => {
    const subjectOf = (subject: string) => read({ subject }).facts[0].subject;
    expect(subjectOf('card')).toBe('');
    expect(read({ subject: 'aircon' }).facts[0].subject).toBe('');
    expect(
      read({ quote: 'Mr Osei', summary: 'The deposit is unpaid.', subject: 'deposit' }).facts[0]
        .subject,
    ).toBe('deposit');
  });

  it('ignores facts about sources that do not exist', () => {
    const { facts, rejections } = groundNight([], {
      entries: [{ sourceId: 'evt_404', facts: [makeReading()] }],
    });
    expect(facts).toEqual([]);
    expect(rejections).toEqual([{ sourceId: 'evt_404', reason: 'unknown_source' }]);
  });
});
