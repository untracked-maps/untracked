import { BehaviorSubject, from, NEVER, of, Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type Memory, type RemindToInstallInputs, remindToInstall } from './remind-to-install';

const NEW: Memory = { days: [], used: false, later: [] };

type Run = { readonly shown: readonly boolean[]; readonly memory: Memory };

const ran = (kept: Memory, today: string, inputs: Partial<RemindToInstallInputs>): Run => {
  const memory = new BehaviorSubject(kept);
  const shown: boolean[] = [];
  remindToInstall({ remembered: () => memory.value, remember: (next): void => memory.next(next), today: () => today })({
    returns: NEVER,
    signs: NEVER,
    answers: NEVER,
    free: of(true),
    installable: of(true),
    ...inputs
  }).subscribe((now) => {
    shown.push(now);
  });
  return { shown, memory: memory.value };
};

const RETURN: Partial<RemindToInstallInputs> = { returns: of(undefined) };

describe('what the device keeps', () => {
  it('keeps the day of a first opening', () => {
    expect(ran(NEW, '2026-12-21', RETURN).memory).toEqual({ days: ['2026-12-21'], used: false, later: [] });
  });

  it('keeps a day once', () => {
    expect(ran({ ...NEW, days: ['2026-12-21'] }, '2026-12-21', RETURN).memory.days).toEqual(['2026-12-21']);
  });

  it('keeps three days at most', () => {
    const days = ['2026-12-21', '2026-12-22', '2026-12-23'];

    expect(ran({ ...NEW, days }, '2026-12-24', RETURN).memory.days).toEqual(days);
  });

  it('keeps that the visitor has used the app', () => {
    expect(ran(NEW, '2026-12-21', { signs: of(undefined) }).memory).toEqual({ days: [], used: true, later: [] });
  });

  it('keeps the day of each answer', () => {
    expect(ran({ ...NEW, later: ['2026-12-21'] }, '2027-01-04', { answers: of(undefined) }).memory.later).toEqual([
      '2026-12-21',
      '2027-01-04'
    ]);
  });
});

describe('when the visitor is reminded', () => {
  it.each<[string, Memory, string, boolean]>([
    ['not on the second day of use', { ...NEW, days: ['2026-12-20'] }, '2026-12-21', false],
    ['on the third day of use', { ...NEW, days: ['2026-12-18', '2026-12-20'] }, '2026-12-21', true],
    ['on the first day once the app is used', { ...NEW, used: true }, '2026-12-21', true],
    ['not thirteen days after an answer', { ...NEW, used: true, later: ['2026-12-21'] }, '2027-01-03', false],
    ['fourteen days after an answer', { ...NEW, used: true, later: ['2026-12-21'] }, '2027-01-04', true],
    ['never after two answers', { ...NEW, used: true, later: ['2026-12-01', '2026-12-21'] }, '2027-06-01', false]
  ])('%s', (_, memory, today, reminded) => {
    expect(ran(memory, today, RETURN).shown).toEqual([reminded]);
  });

  it('only while the map is free', () => {
    const free = new Subject<boolean>();
    const shown: boolean[] = [];
    remindToInstall({
      remembered: () => ({ ...NEW, used: true }),
      remember: () => undefined,
      today: () => '2026-12-21'
    })({ returns: of(undefined), signs: NEVER, answers: NEVER, free, installable: of(true) }).subscribe((now) => {
      shown.push(now);
    });
    from([false, true, true, false]).subscribe(free);

    expect(shown).toEqual([false, true, false]);
  });

  it('only while the app can be installed', () => {
    expect(ran({ ...NEW, used: true }, '2026-12-21', { ...RETURN, installable: of(true, false) }).shown).toEqual([true, false]);
  });

  it('no longer once the visitor has answered', () => {
    const shown: boolean[] = [];
    const memory = new BehaviorSubject<Memory>({ ...NEW, used: true });
    const answers = new Subject<void>();
    remindToInstall({
      remembered: () => memory.value,
      remember: (next): void => memory.next(next),
      today: () => '2026-12-21'
    })({ returns: of(undefined), signs: NEVER, answers, free: of(true), installable: of(true) }).subscribe((now) => {
      shown.push(now);
    });
    answers.next();

    expect(shown).toEqual([true, false]);
  });
});
