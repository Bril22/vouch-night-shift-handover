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

  it.each([
    'Night of 27 May 23:00 → 28 May 07:00',
    'Night of Wed 27 May 23:00 - 07:00',
    'Night of 27-28 May',
    '27/28 May 2026',
    'Night shift, morning of Thu 28 May',
    'Night shift ending 28 May',
    '5月28日早上',
    'Night of 27 May 2300-0700',
    'Night of 27 May 11-7',
    '27 May 11pm-7am',
  ])('reads "%s" as the night ending 28 May', (heading) => {
    expect(readNightHeading(heading, MORNING)).toMatchObject({
      morning: '2026-05-28',
      warnings: [],
    });
  });

  it('knows a plain date from a heading about something else', () => {
    expect(readNightHeading('Thu 28 May', MORNING).isOnlyDate).toBe(true);
    expect(readNightHeading('Vendor visit Sat 30 May', MORNING).isOnlyDate).toBe(false);
  });

  it('warns about headings that contradict themselves', () => {
    expect(readNightHeading('Night of Mon 27 May → Thu 28 May', MORNING).warnings).toHaveLength(1);
    expect(readNightHeading('Night of 25 May → 28 May', MORNING).warnings).toHaveLength(1);
    expect(
      readNightHeading('Night of 27 May, for the morning team', MORNING).warnings,
    ).toHaveLength(1);
  });
});

describe('parseProse', () => {
  it('splits the sample log into verbatim entries of one night', () => {
    const { proseText } = sampleRequest(MORNING);
    const { entries, introduction, warnings } = parseProse(proseText, MORNING);

    expect(warnings).toEqual([]);
    expect(entries).toHaveLength(11);
    expect(introduction.map(({ text }) => text)).toEqual([
      expect.stringMatching(/^Night logs/),
      expect.stringMatching(/^> Some nights/),
      expect.stringMatching(/system was down/),
    ]);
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
    expect(entries).toEqual([
      expect.objectContaining({ text: 'one', heading: 'Rooms', morning: '2026-05-28' }),
    ]);
  });

  it('does not move the night for a smaller heading that mentions a date', () => {
    const { entries } = parseProse(
      '## Night of 27 May\n### Vendor visit Sat 30 May\n- aircon 112',
      MORNING,
    );
    expect(entries[0]).toMatchObject({
      heading: 'Vendor visit Sat 30 May',
      morning: '2026-05-28',
    });
  });

  it('starts a night at a bold or plain line', () => {
    const { entries } = parseProse(
      '## Night of 27 May\n- one\n\n**Night of 28 May → 29 May**\n- two\n\nNight of 29 May\n- three',
      MORNING,
    );
    expect(entries.map(({ morning }) => morning)).toEqual(['2026-05-28', '2026-05-29', MORNING]);
  });

  it('keeps nested bullets with the line they belong to', () => {
    const { entries } = parseProse(
      '## Night of 27 May\n- Room 305:\n  - aircon dead\n  - toilet blocked\n- 306 fine',
      MORNING,
    );
    expect(entries.map(({ text }) => text)).toEqual([
      'Room 305:\n  - aircon dead\n  - toilet blocked',
      '306 fine',
    ]);
  });

  it('keeps nested bullets together across blank lines', () => {
    const { entries } = parseProse(
      '## Night of 27 May\n- Room 305:\n\n  - aircon dead\n\n- 306 fine\n\nPlain line',
      MORNING,
    );
    expect(entries.map(({ text }) => text)).toEqual([
      'Room 305:\n  - aircon dead',
      '306 fine',
      'Plain line',
    ]);
  });

  it('never drops text that carries news', () => {
    const texts = (log: string) => parseProse(log, MORNING).entries.map(({ text }) => text);
    expect(texts('> 23:50 Room 305 guest collapsed\n\n## Night of 28 May\n- one')).toHaveLength(2);
    expect(texts('## Night of 28 May\n### 412 smoke in the corridor\n### Rooms\n- one')).toEqual([
      '412 smoke in the corridor',
      'one',
    ]);
    expect(texts('## Night of 28 May: 305 collapsed')).toEqual(['305 collapsed']);
    expect(texts('## Night of 28 → 29 May: fire alarm, building evacuated')).toEqual([
      'fire alarm, building evacuated',
    ]);
    expect(texts('## Night of 28 May 2300-0700\n- one')).toEqual(['one']);
  });

  it.each(['### 28 May', '**28 May 02:00**', '### To do for day shift, Thu 28 May'])(
    'keeps notes under "%s" with the night that ends on 28 May',
    (heading) => {
      const { entries, warnings } = parseProse(
        `## Night of 27 May → 28 May\n${heading}\n- 301 guest fell`,
        MORNING,
      );
      expect(entries).toEqual([expect.objectContaining({ morning: '2026-05-28' })]);
      expect(warnings).toEqual([]);
    },
  );

  it('warns when a heading inside a night gives another date', () => {
    const { entries, warnings } = parseProse(
      '# Night of 27 May\n## Fri 29 May – Maria covering\n- one',
      MORNING,
    );
    expect(entries[0].morning).toBe('2026-05-28');
    expect(warnings).toHaveLength(1);
  });

  it('reads handover headings as nights, and says how', () => {
    const { entries, warnings } = parseProse('## Handover 28 May\n- one', MORNING);
    expect(entries[0]).toMatchObject({ morning: '2026-05-29', isDated: true });
    expect(warnings).toHaveLength(1);
  });

  it('reads Windows line endings', () => {
    expect(parseProse('## Night of 27 May\r\n- one\r\n- two\r\n', MORNING).entries).toHaveLength(2);
  });

  it('keeps text without a date, and says so', () => {
    const { entries, warnings } = parseProse('Leak in the lobby.', MORNING);
    expect(entries[0]).toMatchObject({ id: 'log-undated-01', morning: MORNING, isDated: false });
    expect(warnings).toHaveLength(1);
  });

  it('returns nothing for blank text', () => {
    expect(parseProse(' \n\n', MORNING)).toEqual({
      entries: [],
      introduction: [],
      warnings: [],
    });
  });
});
