import { NEVER, type Observable } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import { locateAtOpening, type Opening, type OpeningNotice } from './locate-at-opening';
import type { LocateResult } from './locate-me';

const NOTRE_DAME = { longitude: 2.3499, latitude: 48.853 };
const LOUVRE = { longitude: 2.3376, latitude: 48.8606 };

const RESULTS: Readonly<Record<string, LocateResult>> = {
  n: { kind: 'located', position: NOTRE_DAME },
  l: { kind: 'located', position: LOUVRE },
  u: { kind: 'position-unavailable' }
};

const PERMISSIONS: Readonly<Record<string, PermissionState>> = { g: 'granted', p: 'prompt', d: 'denied' };

const OPENINGS: Readonly<Record<string, Opening>> = {
  f: { view: { center: NOTRE_DAME, zoom: 15.5 }, notice: 'position-stays-on-device' },
  n: { view: { center: NOTRE_DAME, zoom: 15.5 } },
  l: { view: { center: LOUVRE, zoom: 15.5 }, notice: 'position-stays-on-device' },
  t: { notice: 'tap-to-locate' },
  q: {}
};

type Marbles = {
  readonly permission: string;
  readonly position?: string;
  readonly told?: readonly OpeningNotice[];
  readonly toldMarbles?: string;
  readonly moves?: string;
  readonly address?: Parameters<ReturnType<typeof locateAtOpening>>[0]['address'];
  readonly installed?: boolean;
  readonly absence?: number;
};

const openingsOf = (
  {
    permission,
    position = 'n|',
    told = [],
    toldMarbles = 'x|',
    moves = '',
    address = 'nothing',
    installed = false,
    absence
  }: Marbles,
  expected: string
): void =>
  new TestScheduler((actual, wanted) => expect(actual).toEqual(wanted)).run(({ cold, hot, expectObservable }) => {
    const opening$ = locateAtOpening({
      readPermission: () => cold(permission, PERMISSIONS),
      locate: (): Observable<LocateResult> => cold(position, RESULTS),
      toldBefore: (notice) => cold(toldMarbles, { x: told.includes(notice), y: true }),
      absence: () => absence
    })({ address, installed, moves: moves === '' ? NEVER : hot(moves, { m: undefined }) });
    expectObservable(opening$).toBe(expected, OPENINGS);
  });

const subscriptionsOf = ({ permission, address = 'nothing' }: Marbles): number =>
  new TestScheduler((actual, wanted) => expect(actual).toEqual(wanted)).run(({ cold, flush }) => {
    const position = cold<LocateResult>('-n|', RESULTS);
    const read = cold(permission, PERMISSIONS);
    locateAtOpening({
      readPermission: () => read,
      locate: () => position,
      toldBefore: () => cold('x|', { x: false }),
      absence: () => undefined
    })({
      address,
      installed: true,
      moves: NEVER
    }).subscribe();
    flush();
    return position.subscriptions.length + read.subscriptions.length;
  });

describe('the map at opening', () => {
  it('opens on the visitor whose position is allowed, and tells them once it stays on their device', () => {
    openingsOf({ permission: 'g|' }, '(f|)');
  });

  it('opens on the visitor without a word when they were told before', () => {
    openingsOf({ permission: 'g|', told: ['position-stays-on-device'] }, '(n|)');
  });

  it('opens on the first position found', () => {
    openingsOf({ permission: 'g|', position: 'u-l-n|' }, '--(l|)');
  });

  it('opens only once however often the position arrives', () => {
    openingsOf({ permission: 'g|', position: 'n-l|' }, '(f|)');
  });

  it('reads the permission only once', () => {
    openingsOf({ permission: 'gg|' }, '(f|)');
  });

  it('tells the notice only once however often the device answers', () => {
    openingsOf({ permission: 'g|', toldMarbles: 'xy|' }, '(f|)');
  });
});

describe('the map at opening when the position is late or missing', () => {
  it('stays where it opened when the device cannot find the position', () => {
    openingsOf({ permission: 'g|', position: 'u|' }, '-|');
  });

  it('stays where the visitor put it when they move before the position arrives', () => {
    openingsOf({ permission: 'g|', position: '--n|', moves: '-m' }, '-|');
  });
});

describe('the map at opening without the position', () => {
  it('tells the visitor once to tap the arrow when their position is not allowed yet', () => {
    openingsOf({ permission: 'p|' }, '(t|)');
  });

  it('tells the visitor once to tap the arrow when they refused their position', () => {
    openingsOf({ permission: 'd|' }, '(t|)');
  });
  it('never looks for the position of a visitor who did not allow it', () => {
    expect(subscriptionsOf({ permission: 'p|' })).toBe(1);
  });

  it('says nothing more to a visitor told to tap the arrow before', () => {
    openingsOf({ permission: 'p|', told: ['tap-to-locate'] }, '(q|)');
  });
});

describe('the map at opening on an address that shows something', () => {
  it('keeps what the address shows', () => {
    openingsOf({ permission: 'g|', address: 'link' }, '|');
  });

  it('reads nothing when the address shows something', () => {
    expect(subscriptionsOf({ permission: 'g|', address: 'link' })).toBe(0);
  });
});

describe('the app opened again on its own last view', () => {
  it('opens on the visitor when it is installed and was closed since', () => {
    openingsOf({ permission: 'g|', address: 'last-view', installed: true }, '(f|)');
  });

  it('opens on the visitor when it is installed and was left for long', () => {
    openingsOf({ permission: 'g|', address: 'last-view', installed: true, absence: 600_000 }, '(f|)');
  });

  it('keeps its view when it is installed and was left for a moment', () => {
    openingsOf({ permission: 'g|', address: 'last-view', installed: true, absence: 599_999 }, '|');
  });

  it('keeps its view in a tab of the browser', () => {
    openingsOf({ permission: 'g|', address: 'last-view' }, '|');
  });

  it('keeps what a link shows, installed and closed since', () => {
    openingsOf({ permission: 'g|', address: 'link', installed: true }, '|');
  });

  it('opens on the visitor without an address, even left for a moment', () => {
    openingsOf({ permission: 'g|', installed: true, absence: 1 }, '(f|)');
  });
});
