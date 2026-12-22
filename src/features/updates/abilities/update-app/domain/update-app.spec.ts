import { asyncScheduler, NEVER, type Observable, of, ReplaySubject, Subject } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import { type UpdateAppInputs, type UpdateAppPorts, updateApp, updateNow } from './update-app';

const SHOWN = { y: true, n: false } as const;

type Marbles = Readonly<Partial<Record<keyof UpdateAppInputs, string>>>;

type Case = {
  readonly marbles?: Marbles;
  readonly ports?: Partial<UpdateAppPorts>;
  readonly answer?: string;
};

const kept = (states: Observable<boolean>): Observable<boolean> => {
  const last = new ReplaySubject<boolean>(1);
  states.subscribe(last);
  return last;
};

const expectOffered = ({ marbles = {}, ports = {}, answer = '(y|)' }: Case, expected: string, until = '30m !'): void =>
  new TestScheduler((actual, wanted) => expect(actual).toEqual(wanted)).run(({ cold, hot, expectObservable }) => {
    const { returns = 'r', missing = '-', free = 'y', online = 'y' } = marbles;
    const offered$ = updateApp({
      newVersion: () => cold(answer, SHOWN),
      openedFor: () => asyncScheduler.now(),
      textArrived: () => false,
      remembersReload: () => false,
      reload: () => undefined,
      ...ports
    })({
      returns: hot(returns),
      missing: hot(missing),
      free: kept(hot(free, SHOWN)),
      online: kept(hot(online, SHOWN))
    });

    expectObservable(offered$, until).toBe(expected, SHOWN);
  });

const reloadsWhen = (delay: string, ports: Partial<UpdateAppPorts> = {}, free = 'y'): number => {
  const reloads: string[] = [];
  new TestScheduler(() => undefined).run(({ cold, hot }) => {
    updateApp({
      newVersion: () => of(true),
      openedFor: () => asyncScheduler.now(),
      textArrived: () => false,
      remembersReload: () => true,
      reload: () => {
        reloads.push('reload');
      },
      ...ports
    })({ returns: hot(`${delay} r`), missing: NEVER, free: cold(free, SHOWN), online: of(true) }).subscribe();
  });
  return reloads.length;
};

describe('the reload of the app by itself', () => {
  it.each([
    ['as soon as the app opens', '0ms', 1],
    ['just before 15 seconds', '14999ms', 1],
    ['no more from 15 seconds', '15s', 0]
  ])('happens %s', (_, delay, reloads) => {
    expect(reloadsWhen(delay)).toBe(reloads);
  });

  it('does not happen while the map is taken', () => {
    expect(reloadsWhen('1ms', {}, 'n')).toBe(0);
  });

  it('does not happen after a text shared to the app', () => {
    expect(reloadsWhen('1ms', { textArrived: () => true })).toBe(0);
  });

  it('does not happen when the browser does not remember it', () => {
    expect(reloadsWhen('1ms', { remembersReload: () => false })).toBe(0);
  });

  it('is remembered only when it happens', () => {
    const asked: string[] = [];
    reloadsWhen('15s', {
      remembersReload: () => {
        asked.push('asked');
        return true;
      }
    });

    expect(asked).toEqual([]);
  });

  it('offers nothing', () => {
    expectOffered({ ports: { remembersReload: () => true } }, '(n|)');
  });
});

describe('the update offered', () => {
  it('comes with the new version', () => {
    expectOffered({ marbles: { returns: '-r' } }, 'ny');
  });

  it('stays once the new version is found', () => {
    expectOffered({ marbles: { returns: '-r-r-r' } }, 'ny');
  });

  it('comes ten minutes later at most', () => {
    expectOffered({ marbles: { returns: '-' } }, 'n 599999ms y');
  });

  it('does not come without a new version', () => {
    expectOffered({ answer: '(n|)' }, 'n');
  });

  it('waits for the answer of the check under way', () => {
    expectOffered({ marbles: { returns: 'rr' }, answer: '--(y|)' }, 'n-y');
  });

  it('waits for a free map', () => {
    expectOffered({ marbles: { returns: '-r', free: 'n--y--n' } }, 'n--y--n');
  });

  it('waits for the network', () => {
    expectOffered({ marbles: { returns: '-r', online: 'n--y--n' } }, 'n--y--n');
  });
});

describe('the update offered for a missing file', () => {
  it('comes at once, even on a map that is taken', () => {
    expectOffered({ marbles: { returns: '-', missing: '--m', free: 'n' } }, 'n-y');
  });

  it('comes even when the failure takes the rest of the app away', () => {
    expectOffered({ marbles: { returns: '-', missing: '--m', free: 'n#' } }, 'n-y');
  });

  it('is not offered by a failure alone', () => {
    expectOffered({ marbles: { returns: '-r', free: 'y--#' } }, 'ny-n');
  });

  it('comes after the new version was found', () => {
    expectOffered({ marbles: { returns: '-r', missing: '---m', free: 'n' } }, 'n--y');
  });

  it('checks once for files missing together', () => {
    expectOffered({ marbles: { returns: '-', missing: 'mm', free: 'n' }, answer: '--(y|)' }, 'n-y');
  });

  it('does not come without a new version', () => {
    expectOffered({ marbles: { returns: '-', missing: '--m', free: 'n' }, answer: '(n|)' }, 'n');
  });

  it('does not come without the network', () => {
    expectOffered({ marbles: { returns: '-', missing: '--m', online: 'n' } }, 'n');
  });
});

type Told = { readonly reloads: number; readonly refusals: readonly string[] };

const updated = (answers: readonly Observable<boolean>[]): Told => {
  const waiting = [...answers];
  const reloads: string[] = [];
  const refusals: string[] = [];
  const asks = new Subject<void>();
  updateNow({
    siteAnswers: () => waiting.shift() ?? NEVER,
    reload: () => {
      reloads.push('reload');
    }
  })(asks).subscribe((refusal) => {
    refusals.push(refusal);
  });
  answers.map(() => asks.next());
  return { reloads: reloads.length, refusals };
};

describe('the update asked by the visitor', () => {
  it('reloads the app once the site answers', () => {
    expect(updated([of(true)])).toEqual({ reloads: 1, refusals: [] });
  });

  it('leaves the app as it is when the site does not answer', () => {
    expect(updated([of(false)])).toEqual({ reloads: 0, refusals: ['unreachable'] });
  });

  it('can be asked again', () => {
    expect(updated([of(false), of(true)])).toEqual({ reloads: 1, refusals: ['unreachable'] });
  });

  it('waits for the answer under way', () => {
    expect(updated([NEVER, of(true)])).toEqual({ reloads: 0, refusals: [] });
  });
});
