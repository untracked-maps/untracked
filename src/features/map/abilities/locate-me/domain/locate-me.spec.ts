import { NEVER, type Observable, of } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import { type Located, type LocateMeStatus, type LocateResult, locateMe } from './locate-me';

const NOTRE_DAME: Located = { kind: 'located', position: { longitude: 2.3499, latitude: 48.853 } };
const LOCATING: LocateMeStatus = { kind: 'locating' };
const flownToNotreDame = (zoom: number): LocateMeStatus => ({
  kind: 'located',
  move: 'flight',
  turn: 'kept',
  view: { center: NOTRE_DAME.position, zoom }
});
const DENIED: LocateResult = { kind: 'permission-denied' };
const UNAVAILABLE: LocateResult = { kind: 'position-unavailable' };
const TIMEOUT: LocateResult = { kind: 'timeout' };
const QUIET: LocateMeStatus = { kind: 'quiet' };
const C = flownToNotreDame(16);

const scheduler = (): TestScheduler => new TestScheduler((actual, expected) => expect(actual).toEqual(expected));

const noHeading = (): Observable<undefined> => of(undefined);

describe('locate me', () => {
  it('says nothing until the visitor asks to be located', () => {
    scheduler().run(({ cold, hot, expectObservable }) => {
      const status$ = locateMe({ locate: () => cold('p|', { p: NOTRE_DAME }), heading: noHeading })({
        requests: hot('---'),
        interruptions: NEVER,
        openings: NEVER
      });

      expectObservable(status$).toBe('---');
    });
  });

  it('looks for the position as soon as the visitor asks', () => {
    scheduler().run(({ hot, expectObservable }) => {
      const status$ = locateMe({ locate: () => hot('---'), heading: noHeading })({
        requests: hot('-r', { r: 13 }),
        interruptions: NEVER,
        openings: NEVER
      });

      expectObservable(status$).toBe('-l', { l: LOCATING });
    });
  });

  it('flies to the position at street level once it arrives', () => {
    scheduler().run(({ cold, hot, expectObservable }) => {
      const status$ = locateMe({ locate: () => cold('--p', { p: NOTRE_DAME }), heading: noHeading })({
        requests: hot('-r', { r: 13 }),
        interruptions: NEVER,
        openings: NEVER
      });

      expectObservable(status$).toBe('-l-c', { l: LOCATING, c: C });
    });
  });

  it('keeps a closer zoom level than the street', () => {
    scheduler().run(({ cold, hot, expectObservable }) => {
      const status$ = locateMe({ locate: () => cold('-p', { p: NOTRE_DAME }), heading: noHeading })({
        requests: hot('-r', { r: 18 }),
        interruptions: NEVER,
        openings: NEVER
      });

      expectObservable(status$).toBe('-lc', { l: LOCATING, c: flownToNotreDame(18) });
    });
  });

  it('tells the visitor they refused to share their position', () => {
    scheduler().run(({ cold, hot, expectObservable }) => {
      const status$ = locateMe({ locate: () => cold('-d|', { d: DENIED }), heading: noHeading })({
        requests: hot('-r', { r: 13 }),
        interruptions: NEVER,
        openings: NEVER
      });

      expectObservable(status$).toBe('-ld', { l: LOCATING, d: DENIED });
    });
  });

  it('tells the visitor their position cannot be found', () => {
    scheduler().run(({ cold, hot, expectObservable }) => {
      const status$ = locateMe({ locate: () => cold('-u|', { u: UNAVAILABLE }), heading: noHeading })({
        requests: hot('-r', { r: 13 }),
        interruptions: NEVER,
        openings: NEVER
      });

      expectObservable(status$).toBe('-lu', { l: LOCATING, u: UNAVAILABLE });
    });
  });

  it('tells the visitor their position did not arrive in time', () => {
    scheduler().run(({ cold, hot, expectObservable }) => {
      const status$ = locateMe({ locate: () => cold('-t|', { t: TIMEOUT }), heading: noHeading })({
        requests: hot('-r', { r: 13 }),
        interruptions: NEVER,
        openings: NEVER
      });

      expectObservable(status$).toBe('-lt', { l: LOCATING, t: TIMEOUT });
    });
  });

  it('looks for the position again once a refusal is told', () => {
    scheduler().run(({ cold, hot, expectObservable }) => {
      const status$ = locateMe({ locate: () => cold('-d|', { d: DENIED }), heading: noHeading })({
        requests: hot('-r--r', { r: 13 }),
        interruptions: NEVER,
        openings: NEVER
      });

      expectObservable(status$).toBe('-ld-ld', { l: LOCATING, d: DENIED });
    });
  });

  it('asks for the position once while it is on its way, however often the visitor asks', () => {
    scheduler().run(({ cold, hot, expectSubscriptions }) => {
      const position$ = cold('---p', { p: NOTRE_DAME });
      locateMe({ locate: () => position$, heading: noHeading })({
        requests: hot('-rr', { r: 13 }),
        interruptions: NEVER,
        openings: NEVER
      }).subscribe();

      expectSubscriptions(position$.subscriptions).toBe('-^');
    });
  });

  it('asks for the position once, however many parts of the page watch it', () => {
    scheduler().run(({ cold, hot, expectObservable, expectSubscriptions }) => {
      const position$ = cold('-p|', { p: NOTRE_DAME });
      const status$ = locateMe({ locate: () => position$, heading: noHeading })({
        requests: hot('-r', { r: 13 }),
        interruptions: NEVER,
        openings: NEVER
      });

      expectObservable(status$);
      expectObservable(status$);

      expectSubscriptions(position$.subscriptions).toBe('-^-!');
    });
  });
});

describe('locate me, as something else moves the map', () => {
  it('says nothing when the map moves before the visitor asks', () => {
    scheduler().run(({ cold, hot, expectObservable }) => {
      const status$ = locateMe({ locate: () => cold('p|', { p: NOTRE_DAME }), heading: noHeading })({
        requests: hot('---'),
        interruptions: hot('-m', { m: undefined }),
        openings: NEVER
      });

      expectObservable(status$).toBe('---');
    });
  });

  it('stops following the visitor and telling them about it once the map moves', () => {
    scheduler().run(({ cold, hot, expectObservable }) => {
      const status$ = locateMe({ locate: () => cold('-p', { p: NOTRE_DAME }), heading: noHeading })({
        requests: hot('-r', { r: 13 }),
        interruptions: hot('---m', { m: undefined }),
        openings: NEVER
      });

      expectObservable(status$).toBe('-lcq', { l: LOCATING, c: C, q: QUIET });
    });
  });

  it('stops telling the visitor why they could not be located once the map moves, once', () => {
    scheduler().run(({ cold, hot, expectObservable }) => {
      const status$ = locateMe({ locate: () => cold('-d|', { d: DENIED }), heading: noHeading })({
        requests: hot('-r', { r: 13 }),
        interruptions: hot('---mm', { m: undefined }),
        openings: NEVER
      });

      expectObservable(status$).toBe('-ldq', { l: LOCATING, d: DENIED, q: QUIET });
    });
  });

  it('keeps looking for the position while the map moves', () => {
    scheduler().run(({ hot, expectObservable }) => {
      const position$ = hot('----p', { p: NOTRE_DAME });
      const status$ = locateMe({ locate: () => position$, heading: noHeading })({
        requests: hot('-r', { r: 13 }),
        interruptions: hot('--m', { m: undefined }),
        openings: NEVER
      });

      expectObservable(status$).toBe('-l--c', { l: LOCATING, c: C });
    });
  });
});
