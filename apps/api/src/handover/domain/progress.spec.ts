import { makeFact, nightOf, proseNight } from '../../../test/builders.js';
import type { Fact } from './fact.js';
import { progressOf } from './progress.js';
import { buildTracks } from './track.js';

const on = (morning: string, status: string, id = `evt_${morning}`) =>
  makeFact({ entry: nightOf(morning, { id, status }) });

const progress = (facts: Fact[], morning = '2026-05-30', forcedOpen?: Set<Fact>) =>
  progressOf(buildTracks(facts)[0], morning, forcedOpen);

describe('progressOf', () => {
  it('follows one matter from new to resolved earlier', () => {
    const facts = [on('2026-05-27', 'unresolved'), on('2026-05-29', 'resolved')];
    const states = ['2026-05-27', '2026-05-28', '2026-05-29', '2026-05-30'].map(
      (morning) => progress(facts, morning)?.state,
    );
    expect(states).toEqual(['new_tonight', 'still_open', 'newly_resolved', 'resolved_earlier']);
  });

  it('knows nothing about a matter before it happened', () => {
    expect(progress([on('2026-05-30', 'unresolved')], '2026-05-29')).toBeNull();
  });

  it('shows a routine entry on its own night only', () => {
    const facts = [on('2026-05-29', 'resolved')];
    expect(progress(facts, '2026-05-29')).toMatchObject({ state: 'new_tonight', isOpen: false });
    expect(progress(facts, '2026-05-30')).toBeNull();
  });

  it('reports a problem opened and closed in one shift as new and closed', () => {
    const facts = [
      makeFact({
        entry: nightOf('2026-05-30', { id: 'a', timestamp: '2026-05-29T23:30:00+08:00' }),
      }),
      on('2026-05-30', 'resolved', 'b'),
    ];
    expect(progress(facts)).toMatchObject({ state: 'new_tonight', isOpen: false });
    expect(progress(facts, '2026-05-31')).toBeNull();
  });

  it('opens a new episode when a settled matter comes back', () => {
    const facts = [
      on('2026-05-27', 'unresolved'),
      on('2026-05-28', 'resolved'),
      on('2026-05-29', 'pending'),
    ];
    expect(progress(facts, '2026-05-29')).toMatchObject({
      state: 'new_tonight',
      isOpen: true,
      reopenedAfter: '2026-05-28',
    });
    expect(progress(facts, '2026-05-30')?.state).toBe('still_open');
  });

  it('does not close on an assumption', () => {
    const facts = [
      on('2026-05-28', 'unresolved'),
      makeFact({ effect: 'assumed_resolved', entry: proseNight('2026-05-29'), rooms: ['501'] }),
    ];
    expect(progress(facts)).toMatchObject({ state: 'still_open', isOpen: true });
  });

  it('stays open when the order within one night is unknown', () => {
    const facts = [
      on('2026-05-29', 'unresolved'),
      makeFact({ effect: 'resolves', entry: proseNight('2026-05-29'), rooms: ['501'] }),
    ];
    expect(progress(facts)?.isOpen).toBe(true);
  });

  it('does not let another guest or another topic close it', () => {
    const open = makeFact({
      topic: 'occupancy',
      entry: nightOf('2026-05-28', { guest: 'Ana', status: 'unresolved' }),
    });
    const closed = (change: Partial<Fact>, guest: string) =>
      makeFact({
        topic: 'occupancy',
        ...change,
        entry: nightOf('2026-05-29', { guest, status: 'resolved' }),
      });
    expect(progress([open, closed({}, 'Ana')])?.isOpen).toBe(false);
    expect(progress([open, closed({}, 'Ben')])?.isOpen).toBe(true);
    expect(progress([open, closed({ topic: 'check_in' }, 'Ana')])?.isOpen).toBe(true);
  });

  it('keeps a closed entry open when it is contradicted', () => {
    const fact = on('2026-05-29', 'resolved');
    expect(progress([fact], '2026-05-30', new Set([fact]))).toMatchObject({
      state: 'still_open',
      isOpen: true,
    });
  });
});
