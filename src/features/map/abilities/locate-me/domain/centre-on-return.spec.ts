import { NEVER, type Observable } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import { centreOnReturn } from './centre-on-return';
import type { LocateResult } from './locate-me';

const NOTRE_DAME = { longitude: 2.3499, latitude: 48.853 };

const RESULTS: Readonly<Record<string, LocateResult>> = {
  n: { kind: 'located', position: NOTRE_DAME },
  u: { kind: 'position-unavailable' }
};

const VIEWS = { v: { center: NOTRE_DAME, zoom: 15.5 } };

const FLAGS: Readonly<Record<string, boolean>> = { t: true, f: false };

const PERMISSIONS: Readonly<Record<string, PermissionState>> = { g: 'granted', p: 'prompt' };

type Marbles = {
  readonly seen: string;
  readonly open?: string;
  readonly moves?: string;
  readonly permission?: string;
  readonly position?: string;
  readonly installed?: boolean;
};

const centredOf = (
  { seen, open = 'f', moves = '', permission = 'g', position = 'n', installed = true }: Marbles,
  expected: string
): void =>
  new TestScheduler((actual, wanted) => expect(actual).toEqual(wanted)).run(({ cold, hot, expectObservable }) => {
    const { scheduler } = cold('');
    const centred = centreOnReturn({
      readPermission: () => cold(permission, PERMISSIONS),
      locate: (): Observable<LocateResult> => cold(position, RESULTS),
      now: () => scheduler.now(),
      keepDeparture: () => undefined
    })({ installed, seen: hot(seen, FLAGS), open: hot(open, FLAGS), moves: moves === '' ? NEVER : hot(moves) });
    expectObservable(centred).toBe(expected, VIEWS);
  });

const departuresKept = (seen: string, leaving: string): readonly number[] => {
  const kept: number[] = [];
  new TestScheduler(() => undefined).run(({ cold, hot, expectObservable }) => {
    const { scheduler } = cold('');
    const centred = centreOnReturn({
      readPermission: () => NEVER,
      locate: () => NEVER,
      now: () => scheduler.now(),
      keepDeparture: (at) => {
        kept.push(at);
      }
    })({ installed: true, seen: hot(seen, FLAGS), open: NEVER, moves: NEVER });
    expectObservable(centred, leaving);
  });
  return kept;
};

describe('the return to the app', () => {
  it('centres the map on the visitor after 10 minutes away', () => {
    centredOf({ seen: 't 9ms f 599999ms t' }, '600010ms v');
  });

  it('leaves the map alone just before 10 minutes', () => {
    centredOf({ seen: 't 9ms f 599998ms t' }, '');
  });

  it('leaves the map alone when the visitor leaves after 10 minutes in the app', () => {
    centredOf({ seen: 't 10m f' }, '');
  });

  it('counts from the first time the app was hidden', () => {
    centredOf({ seen: 't f 5m f 5m t' }, '600003ms v');
  });

  it('centres the map again at each long absence', () => {
    centredOf({ seen: 't f 10m t f 10m t' }, '600002ms v 600001ms v');
  });

  it('centres the map once however often the position arrives', () => {
    centredOf({ seen: 't f 10m t', position: 'n-n' }, '600002ms v');
  });

  it('leaves the map alone in a tab of the browser', () => {
    centredOf({ seen: 't f 10m t', installed: false }, '|');
  });
});

describe('the return to the app with something open', () => {
  it('leaves the map alone, even once it is closed', () => {
    centredOf({ seen: 't f 10m t', open: 't 11m f' }, '');
  });

  it('leaves the map alone when something opens before the position arrives', () => {
    centredOf({ seen: 't f 10m t', position: '---n', open: 'f 10m 2ms t' }, '');
  });
});

describe('the return to the app when the position is late or missing', () => {
  it('centres the map once the position arrives', () => {
    centredOf({ seen: 't f 10m t', position: '---n' }, '600005ms v');
  });

  it('leaves the map where the visitor put it before the position arrives', () => {
    centredOf({ seen: 't f 10m t', position: '---n', moves: '600003ms m' }, '');
  });

  it('gives up when the visitor leaves again before the position arrives', () => {
    centredOf({ seen: 't f 10m t f', position: '---n' }, '');
  });

  it('leaves the map alone when the position is not found', () => {
    centredOf({ seen: 't f 10m t', position: 'u' }, '');
  });

  it('leaves the map alone when the position is not allowed', () => {
    centredOf({ seen: 't f 10m t', permission: 'p' }, '');
  });
});

describe('the departures from the app', () => {
  it('are kept when the app is hidden, then when the map is left', () => {
    expect(departuresKept('t 19ms f 9ms t', '400ms !')).toEqual([20, 400]);
  });
});
