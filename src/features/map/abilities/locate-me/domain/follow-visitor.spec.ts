import { NEVER, type Observable, of } from 'rxjs';
import { type RunHelpers, TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import type { Followed } from './follow-visitor';
import { type Located, type LocateMeStatus, locateMe } from './locate-me';

const NOTRE_DAME = { longitude: 2.3499, latitude: 48.853 };
const POINT_NEUF = { longitude: 2.3413, latitude: 48.8571 };
const AT_NOTRE_DAME: Located = { kind: 'located', position: NOTRE_DAME };
const AT_POINT_NEUF: Located = { kind: 'located', position: POINT_NEUF };
const LOCATING: LocateMeStatus = { kind: 'locating' };
const QUIET: LocateMeStatus = { kind: 'quiet' };
const FLOWN: Followed = { kind: 'located', move: 'flight', turn: 'kept', view: { center: NOTRE_DAME, zoom: 16 } };
const OPENING = { center: NOTRE_DAME, zoom: 15.5 };
const JUMPED: Followed = { kind: 'following', move: 'jump', turn: 'kept', view: OPENING };

const glide = (turn: Followed['turn'], bearing?: number, center = NOTRE_DAME): Followed => ({
  kind: 'located',
  move: 'glide',
  turn,
  view: { center, bearing }
});

type Marbles = Pick<RunHelpers, 'cold' | 'hot'>;

const pressedAtNotreDame = (
  { cold, hot }: Marbles,
  presses: string,
  heading: () => Observable<number | undefined>,
  norths = ''
): Observable<LocateMeStatus> =>
  locateMe({ locate: () => cold('-p', { p: AT_NOTRE_DAME }), heading })({
    requests: hot(presses, { r: 13 }),
    norths: hot(norths),
    interruptions: NEVER,
    openings: NEVER
  });

const scheduler = (): TestScheduler => new TestScheduler((actual, expected) => expect(actual).toEqual(expected));

const facing = (heading: number | undefined) => (): Observable<number | undefined> => of(heading);

describe('follow the visitor', () => {
  it('glides to each new position of the visitor, at the same zoom level', () => {
    scheduler().run(({ cold, hot, expectObservable }) => {
      const status$ = locateMe({ locate: () => cold('-p-n', { p: AT_NOTRE_DAME, n: AT_POINT_NEUF }), heading: facing(60) })({
        requests: hot('-r', { r: 13 }),
        norths: NEVER,
        interruptions: NEVER,
        openings: NEVER
      });

      expectObservable(status$).toBe('-lf-g', { l: LOCATING, f: FLOWN, g: glide('kept', undefined, POINT_NEUF) });
    });
  });

  it('turns the map to the heading of the visitor once they press again', () => {
    scheduler().run((helpers) => {
      const status$ = pressedAtNotreDame(helpers, '-r-r', facing(60));

      helpers.expectObservable(status$).toBe('-lfh', { l: LOCATING, f: FLOWN, h: glide('heading', 60) });
    });
  });

  it('puts north back up at the next press, then turns the map to the heading again', () => {
    scheduler().run((helpers) => {
      const status$ = pressedAtNotreDame(helpers, '-r-rrr', facing(60));

      helpers.expectObservable(status$).toBe('-lfhnh', {
        l: LOCATING,
        f: FLOWN,
        h: glide('heading', 60),
        n: glide('north', 0)
      });
    });
  });

  it('puts north back up once with the compass, however often it is pressed, then turns the map again', () => {
    scheduler().run((helpers) => {
      const status$ = pressedAtNotreDame(helpers, '-r-r----r', facing(60), '----nnn');

      helpers.expectObservable(status$).toBe('-lfhn---h', {
        l: LOCATING,
        f: FLOWN,
        h: glide('heading', 60),
        n: glide('north', 0)
      });
    });
  });

  it('keeps the way the map is turned when the compass is pressed before the heading is asked', () => {
    scheduler().run((helpers) => {
      const status$ = pressedAtNotreDame(helpers, '-r---r', facing(60), '---n');

      helpers.expectObservable(status$).toBe('-lf--h', { l: LOCATING, f: FLOWN, h: glide('heading', 60) });
    });
  });

  it('turns the map as the heading of the visitor changes', () => {
    scheduler().run((helpers) => {
      const heading$ = helpers.cold('a-b', { a: 60, b: 90 });
      const status$ = pressedAtNotreDame(helpers, '-r-r', () => heading$);

      helpers
        .expectObservable(status$)
        .toBe('-lfa-b', { l: LOCATING, f: FLOWN, a: glide('heading', 60), b: glide('heading', 90) });
    });
  });

  it('asks for the heading only once the visitor wants the map turned', () => {
    scheduler().run(({ cold, hot, expectSubscriptions }) => {
      const heading$ = cold('a', { a: 60 });
      locateMe({ locate: () => cold('-p', { p: AT_NOTRE_DAME }), heading: () => heading$ })({
        requests: hot('-r-rr', { r: 13 }),
        norths: NEVER,
        interruptions: NEVER,
        openings: NEVER
      }).subscribe();

      expectSubscriptions(heading$.subscriptions).toBe('---^!');
    });
  });
});

describe('follow the visitor, until something else moves the map', () => {
  it('no longer follows the visitor once the map moves', () => {
    scheduler().run(({ cold, hot, expectObservable }) => {
      const status$ = locateMe({ locate: () => cold('-p--n', { p: AT_NOTRE_DAME, n: AT_POINT_NEUF }), heading: facing(60) })({
        requests: hot('-r', { r: 13 }),
        norths: NEVER,
        interruptions: hot('---m', { m: undefined }),
        openings: NEVER
      });

      expectObservable(status$).toBe('-lfq', { l: LOCATING, f: FLOWN, q: QUIET });
    });
  });

  it('locates the visitor again once they press after the map moved', () => {
    scheduler().run(({ cold, hot, expectObservable }) => {
      const status$ = locateMe({ locate: () => cold('-p', { p: AT_NOTRE_DAME }), heading: facing(60) })({
        requests: hot('-r--r', { r: 13 }),
        norths: NEVER,
        interruptions: hot('---m', { m: undefined }),
        openings: NEVER
      });

      expectObservable(status$).toBe('-lfqlf', { l: LOCATING, f: FLOWN, q: QUIET });
    });
  });
});

describe('follow the visitor the map opened on', () => {
  it('jumps to the position the map opens on, then follows the visitor', () => {
    scheduler().run(({ cold, hot, expectObservable }) => {
      const status$ = locateMe({ locate: () => cold('--n', { n: AT_POINT_NEUF }), heading: facing(60) })({
        requests: NEVER,
        norths: NEVER,
        interruptions: NEVER,
        openings: hot('-o', { o: OPENING })
      });

      expectObservable(status$).toBe('-j-g', { j: JUMPED, g: { ...glide('kept', undefined, POINT_NEUF), kind: 'following' } });
    });
  });

  it('turns the map the visitor opened on at their first press', () => {
    scheduler().run(({ hot, expectObservable }) => {
      const status$ = locateMe({ locate: () => NEVER, heading: facing(60) })({
        requests: hot('--r', { r: 13 }),
        norths: NEVER,
        interruptions: NEVER,
        openings: hot('-o', { o: OPENING })
      });

      expectObservable(status$).toBe('-jh', { j: JUMPED, h: { ...glide('heading', 60), kind: 'following' } });
    });
  });
});
