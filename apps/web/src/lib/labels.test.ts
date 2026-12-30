import { describeSource } from './labels';
import type { Source } from './types';

const source: Source = {
  text: '',
  kind: 'event',
  morning: '2026-05-30',
  heading: null,
  localTime: '2026-05-30 00:45',
  room: '309',
  guest: 'Ana Osei',
  status: 'pending',
};

describe('describeSource', () => {
  it('describes a system entry', () => {
    expect(describeSource(source)).toBe(
      'System log · 2026-05-30 00:45 · room 309 · Ana Osei · status: pending',
    );
  });

  it('leaves out what is not known', () => {
    const note = {
      ...source,
      kind: 'prose' as const,
      localTime: null,
      room: null,
      guest: null,
      status: null,
    };
    expect(describeSource(note)).toBe('Handwritten log · night ending 2026-05-30');
    expect(describeSource({ ...note, morning: null })).toBe('Handwritten log · no date');
  });
});
