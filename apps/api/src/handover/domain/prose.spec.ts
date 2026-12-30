import { sampleRequest } from '../../../test/sample.js';
import { parseProse, readNightHeading } from './prose.js';

const MORNING = '2026-05-30';

describe('readNightHeading', () => {
  it('uses the morning the shift ends on', () => {
    const read = (heading: string) => readNightHeading(heading, MORNING).morning;
    expect(read('Night of Wed 27 May → morning Thu 28 May (relief cover)')).toBe('2026-05-28');
    expect(read('Night of 27 May')).toBe('2026-05-28');
    expect(read('Morning of 28 May')).toBe('2026-05-28');
    expect(read('Maintenance')).toBeNull();
  });

  it('warns about headings that contradict themselves', () => {
    expect(readNightHeading('Night of Mon 27 May → Thu 28 May', MORNING).warnings).toHaveLength(1);
    expect(readNightHeading('Night of 25 May → 28 May', MORNING).warnings).toHaveLength(1);
  });
});

describe('parseProse', () => {
  it('splits the sample log into verbatim entries of one night', () => {
    const { proseText } = sampleRequest(MORNING);
    const { entries, warnings } = parseProse(proseText, MORNING);

    expect(warnings).toEqual([]);
    expect(entries).toHaveLength(11);
    expect(new Set(entries.map((entry) => entry.morning))).toEqual(new Set(['2026-05-28']));
    expect(entries.every((entry) => proseText.includes(entry.text))).toBe(true);
    expect(entries[0].id).toBe('log-2026-05-28-01');
  });

  it('keeps nights apart and numbers them separately', () => {
    const { entries } = parseProse(
      '## Night of 27 May → 28 May\n- one\n- two\n  continued\n\n## Night of 28 May → 29 May\n1. three',
      MORNING,
    );
    expect(entries.map(({ id, text }) => [id, text])).toEqual([
      ['log-2026-05-28-01', 'one'],
      ['log-2026-05-28-02', 'two\n  continued'],
      ['log-2026-05-29-01', 'three'],
    ]);
  });

  it('keeps the night under a smaller heading without a date', () => {
    const { entries } = parseProse('## Night of 27 May\n### Rooms\n- one', MORNING);
    expect(entries[0].morning).toBe('2026-05-28');
  });

  it('keeps text without a date, and says so', () => {
    const { entries, warnings } = parseProse('Leak in the lobby.', MORNING);
    expect(entries[0]).toMatchObject({ id: 'log-undated-01', morning: MORNING, isDated: false });
    expect(warnings).toHaveLength(1);
  });

  it('returns nothing for blank text', () => {
    expect(parseProse(' \n\n', MORNING)).toEqual({ entries: [], warnings: [] });
  });
});
