import { makeEntry, makeReading } from '../../../test/builders.js';
import type { FactReading } from './fact.js';
import { groundNight, isQuoted, unsupportedTerms } from './grounding.js';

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

describe('unsupportedTerms', () => {
  it('accepts numbers and names from the entry', () => {
    expect(unsupportedTerms('Guest Osei in 501 owes SGD 1200 since 2am.', entry)).toEqual([]);
  });

  it('finds invented numbers and names', () => {
    expect(unsupportedTerms('The card of Daniel was declined for SGD 1300.', entry)).toEqual([
      '1300',
      'Daniel',
    ]);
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
      text: 'Card declined in 502, moved from 503.',
    });
    expect(read({ rooms: ['999'] }).facts[0].rooms).toEqual(['501']);
    expect(read({ rooms: ['502', '999'] }, prose).facts[0].rooms).toEqual(['502']);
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
    expect(nothingToReport).toEqual(['log_1']);
    expect(facts.map((fact) => fact.entry.id)).toEqual([entry.id]);
  });

  it('ignores facts about sources that do not exist', () => {
    const { facts, rejections } = groundNight([], {
      entries: [{ sourceId: 'evt_404', facts: [makeReading()] }],
    });
    expect(facts).toEqual([]);
    expect(rejections).toEqual([{ sourceId: 'evt_404', reason: 'unknown_source' }]);
  });
});
