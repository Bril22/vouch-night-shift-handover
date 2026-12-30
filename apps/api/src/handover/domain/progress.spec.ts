import { makeFact, nightOf, proseNight } from '../../../test/builders.js';
import type { Fact } from './fact.js';
import { progressOf } from './progress.js';
import { buildTracks } from './track.js';

const on = (
  morning: string,
  status: string,
  id = `evt_${morning}`,
  timestamp = `${morning}T01:00:00+08:00`,
) => makeFact({ entry: nightOf(morning, { id, status, timestamp }) });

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

  it('keeps a contradictory entry open on later mornings', () => {
    const wallet = makeFact({
      topic: 'security',
      effect: 'opens',
      entry: nightOf('2026-05-29', { status: 'resolved' }),
    });
    expect(progress([wallet])).toMatchObject({ state: 'still_open', isOpen: true });
  });

  it('closes only the matter the closing entry is about', () => {
    const aircon = makeFact({ entry: nightOf('2026-05-28') });
    const remote = makeFact({
      summary: 'The TV remote is missing.',
      entry: nightOf('2026-05-29', { id: 'tv' }),
    });
    const fix = (summary: string) =>
      makeFact({ summary, entry: nightOf('2026-05-30', { id: 'fix', status: 'resolved' }) });

    expect(progress([aircon, fix('The TV remote was replaced.')])).toMatchObject({
      isOpen: true,
      unconfirmedClose: { summary: 'The TV remote was replaced.' },
    });
    expect(progress([aircon, fix('The aircon was repaired.')])?.state).toBe('newly_resolved');
    expect(progress([aircon, remote, fix('The TV remote was replaced.')])).toMatchObject({
      isOpen: true,
      openMatters: [[aircon]],
      unconfirmedClose: null,
    });
  });

  it('reports a finish it could not place, until a later note overrides it', () => {
    const leak = (night: Partial<Fact['entry']>, effect: Fact['effect']) =>
      makeFact({ topic: 'water_leak', effect, entry: night, rooms: ['501'] });
    const worse = leak(proseNight('2026-05-29', { id: 'worse' }), 'continues');
    const fixed = leak(proseNight('2026-05-29', { id: 'zfixed' }), 'resolves');
    const again = leak(nightOf('2026-05-30'), 'opens');
    expect(progress([worse, fixed])).toMatchObject({ isOpen: true, unconfirmedClose: fixed });
    expect(progress([worse, fixed, again])?.unconfirmedClose).toBeNull();
  });

  it('knows when a problem came back after a fix in the same night', () => {
    const at = (id: string, time: string, status: string) =>
      on('2026-05-30', status, id, `2026-05-30T${time}:00+08:00`);
    const facts = [
      at('a', '01:00', 'pending'),
      at('b', '02:00', 'resolved'),
      at('c', '03:00', 'pending'),
    ];
    expect(progress(facts)).toMatchObject({ isOpen: true, unconfirmedClose: null });
  });

  it('keeps a closed entry open when it is contradicted', () => {
    const fact = on('2026-05-29', 'resolved');
    expect(progress([fact], '2026-05-30', new Set([fact]))).toMatchObject({
      state: 'still_open',
      isOpen: true,
    });
  });
});
