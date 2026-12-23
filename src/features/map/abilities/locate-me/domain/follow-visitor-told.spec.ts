import { NEVER, type Observable, of } from 'rxjs';
import { type RunHelpers, TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import type { Followed } from './follow-visitor';
import { type LocateMeStatus, type LocateResult, locateMe, type OpeningView } from './locate-me';

const LOUVRE = { longitude: 2.3376, latitude: 48.8606 };
const POINT_DES_ARTS = { longitude: 2.3375, latitude: 48.8583 };
const RESULTS: Readonly<Record<string, LocateResult>> = {
  p: { kind: 'located', position: LOUVRE },
  a: { kind: 'located', position: POINT_DES_ARTS },
  t: { kind: 'timeout' },
  u: { kind: 'position-unavailable' }
};
const LOCATING: LocateMeStatus = { kind: 'locating' };
const QUIET: LocateMeStatus = { kind: 'quiet' };
const FLOWN: Followed = { kind: 'located', move: 'flight', turn: 'kept', view: { center: LOUVRE, zoom: 16 } };
const OPENING: OpeningView = { center: LOUVRE, zoom: 15.5 };

const glide = (turn: Followed['turn'], told?: Followed['told'], center = LOUVRE, bearing?: number): Followed => ({
  kind: 'located',
  move: 'glide',
  turn,
  view: { center, bearing },
  told
});

const facing =
  (degrees: number | undefined): Followings['heading'] =>
  (): Observable<number | undefined> =>
    of(degrees);

const scheduler = (): TestScheduler => new TestScheduler((actual, expected) => expect(actual).toEqual(expected));

type Marbles = Pick<RunHelpers, 'cold' | 'hot'>;

type Followings = {
  readonly positions: string;
  readonly presses: string;
  readonly heading: () => Observable<number | undefined>;
  readonly moves?: string;
};

const followed = (
  { cold, hot }: Marbles,
  { positions, presses, heading, moves = '' }: Followings
): Observable<LocateMeStatus> =>
  locateMe({ locate: () => cold(positions, RESULTS), heading })({
    requests: hot(presses, { r: 13 }),
    norths: NEVER,
    interruptions: hot(moves, { m: undefined }),
    openings: NEVER
  });

describe('tell the visitor what goes wrong while the map follows them', () => {
  it('tells why the position was lost, and stays on the last position', () => {
    scheduler().run((helpers) => {
      const status$ = followed(helpers, { positions: '-pt', presses: '-r', heading: facing(60) });

      helpers.expectObservable(status$).toBe('-lft', { l: LOCATING, f: FLOWN, t: glide('kept', 'timeout') });
    });
  });

  it('tells each cause of a lost position', () => {
    scheduler().run((helpers) => {
      const status$ = followed(helpers, { positions: '-pu', presses: '-r', heading: facing(60) });

      helpers.expectObservable(status$).toBe('-lfu', { l: LOCATING, f: FLOWN, u: glide('kept', 'position-unavailable') });
    });
  });

  it('follows the visitor again once their position comes back, telling nothing', () => {
    scheduler().run((helpers) => {
      const status$ = followed(helpers, { positions: '-pta', presses: '-r', heading: facing(60) });

      helpers.expectObservable(status$).toBe('-lfta', {
        l: LOCATING,
        f: FLOWN,
        t: glide('kept', 'timeout'),
        a: glide('kept', undefined, POINT_DES_ARTS)
      });
    });
  });

  it('tells the visitor their heading is not known yet when they turn the map', () => {
    scheduler().run((helpers) => {
      const status$ = followed(helpers, { positions: '-p', presses: '-r-r', heading: facing(undefined) });

      helpers.expectObservable(status$).toBe('-lfh', { l: LOCATING, f: FLOWN, h: glide('heading', 'heading-unavailable') });
    });
  });

  it('turns the map once the heading arrives, telling nothing', () => {
    scheduler().run((helpers) => {
      const heading$ = helpers.cold('u-a', { u: undefined, a: 60 });
      const status$ = followed(helpers, { positions: '-p', presses: '-r-r', heading: () => heading$ });

      helpers.expectObservable(status$).toBe('-lfu-a', {
        l: LOCATING,
        f: FLOWN,
        u: glide('heading', 'heading-unavailable'),
        a: glide('heading', undefined, LOUVRE, 60)
      });
    });
  });

  it('stops telling about the heading once north is put back up', () => {
    scheduler().run((helpers) => {
      const status$ = followed(helpers, { positions: '-p', presses: '-r-rr', heading: facing(undefined) });

      helpers.expectObservable(status$).toBe('-lfhn', {
        l: LOCATING,
        f: FLOWN,
        h: glide('heading', 'heading-unavailable'),
        n: glide('north', undefined, LOUVRE, 0)
      });
    });
  });

  it('tells a lost position rather than an unknown heading', () => {
    scheduler().run((helpers) => {
      const status$ = followed(helpers, { positions: '-p--t', presses: '-r-r', heading: facing(undefined) });

      helpers.expectObservable(status$).toBe('-lfh-t', {
        l: LOCATING,
        f: FLOWN,
        h: glide('heading', 'heading-unavailable'),
        t: glide('heading', 'timeout')
      });
    });
  });

  it('tells nothing more once the visitor moves the map', () => {
    scheduler().run((helpers) => {
      const status$ = followed(helpers, { positions: '-pt', presses: '-r', heading: facing(60), moves: '----m' });

      helpers.expectObservable(status$).toBe('-lftq', { l: LOCATING, f: FLOWN, t: glide('kept', 'timeout'), q: QUIET });
    });
  });

  it('tells why the position was lost while following the visitor the map opened on', () => {
    scheduler().run(({ cold, hot, expectObservable }) => {
      const status$ = locateMe({ locate: () => cold('--t', RESULTS), heading: facing(60) })({
        requests: NEVER,
        norths: NEVER,
        interruptions: NEVER,
        openings: hot('-o', { o: OPENING })
      });

      expectObservable(status$).toBe('-j-t', {
        j: { kind: 'following', move: 'jump', turn: 'kept', view: OPENING },
        t: { ...glide('kept', 'timeout'), kind: 'following' }
      });
    });
  });
});
