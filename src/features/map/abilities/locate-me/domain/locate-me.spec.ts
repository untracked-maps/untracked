import { NEVER } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import { type Located, type LocateMeStatus, type LocateResult, locateMe } from './locate-me';

const NOTRE_DAME: Located = { kind: 'located', position: { longitude: 2.3499, latitude: 48.853 } };
const LOCATING: LocateMeStatus = { kind: 'locating' };
const CENTRED_ON_NOTRE_DAME: LocateMeStatus = {
  kind: 'located',
  view: { center: { longitude: 2.3499, latitude: 48.853 }, zoom: 16 }
};
const DENIED: LocateResult = { kind: 'permission-denied' };
const UNAVAILABLE: LocateResult = { kind: 'position-unavailable' };

const QUIET: LocateMeStatus = { kind: 'quiet' };

const scheduler = (): TestScheduler => new TestScheduler((actual, expected) => expect(actual).toEqual(expected));

describe('locate me', () => {
  it('says nothing until the visitor asks to be located', () => {
    scheduler().run(({ cold, hot, expectObservable }) => {
      const status$ = locateMe({ locate: () => cold('p|', { p: NOTRE_DAME }) })({ requests: hot('---'), moves: NEVER });

      expectObservable(status$).toBe('---');
    });
  });

  it('looks for the position as soon as the visitor asks', () => {
    scheduler().run(({ hot, expectObservable }) => {
      const status$ = locateMe({ locate: () => hot('---') })({ requests: hot('-r', { r: undefined }), moves: NEVER });

      expectObservable(status$).toBe('-l', { l: LOCATING });
    });
  });

  it('centres the map on the position at street level once it arrives', () => {
    scheduler().run(({ cold, hot, expectObservable }) => {
      const status$ = locateMe({ locate: () => cold('--p|', { p: NOTRE_DAME }) })({
        requests: hot('-r', { r: undefined }),
        moves: NEVER
      });

      expectObservable(status$).toBe('-l-c', { l: LOCATING, c: CENTRED_ON_NOTRE_DAME });
    });
  });

  it('tells the visitor they refused to share their position', () => {
    scheduler().run(({ cold, hot, expectObservable }) => {
      const status$ = locateMe({ locate: () => cold('-d|', { d: DENIED }) })({
        requests: hot('-r', { r: undefined }),
        moves: NEVER
      });

      expectObservable(status$).toBe('-ld', { l: LOCATING, d: DENIED });
    });
  });

  it('tells the visitor their position cannot be found', () => {
    scheduler().run(({ cold, hot, expectObservable }) => {
      const status$ = locateMe({ locate: () => cold('-u|', { u: UNAVAILABLE }) })({
        requests: hot('-r', { r: undefined }),
        moves: NEVER
      });

      expectObservable(status$).toBe('-lu', { l: LOCATING, u: UNAVAILABLE });
    });
  });

  it('forgets a position still on its way when the visitor asks again', () => {
    scheduler().run(({ cold, hot, expectObservable }) => {
      const status$ = locateMe({ locate: () => cold('--p|', { p: NOTRE_DAME }) })({
        requests: hot('-rr', { r: undefined }),
        moves: NEVER
      });

      expectObservable(status$).toBe('-ll-c', { l: LOCATING, c: CENTRED_ON_NOTRE_DAME });
    });
  });

  it('asks for the position once, however many parts of the page watch it', () => {
    scheduler().run(({ cold, hot, expectObservable, expectSubscriptions }) => {
      const position$ = cold('-p|', { p: NOTRE_DAME });
      const status$ = locateMe({ locate: () => position$ })({ requests: hot('-r', { r: undefined }), moves: NEVER });

      expectObservable(status$);
      expectObservable(status$);

      expectSubscriptions(position$.subscriptions).toBe('-^-!');
    });
  });
});

describe('locate me, as the visitor moves the map', () => {
  it('says nothing when the visitor moves the map before asking', () => {
    scheduler().run(({ cold, hot, expectObservable }) => {
      const status$ = locateMe({ locate: () => cold('p|', { p: NOTRE_DAME }) })({
        requests: hot('---'),
        moves: hot('-m', { m: undefined })
      });

      expectObservable(status$).toBe('---');
    });
  });

  it('stops telling the visitor the map is centred on them once they move it', () => {
    scheduler().run(({ cold, hot, expectObservable }) => {
      const status$ = locateMe({ locate: () => cold('-p|', { p: NOTRE_DAME }) })({
        requests: hot('-r', { r: undefined }),
        moves: hot('---m', { m: undefined })
      });

      expectObservable(status$).toBe('-lcq', { l: LOCATING, c: CENTRED_ON_NOTRE_DAME, q: QUIET });
    });
  });

  it('stops telling the visitor why they could not be located once they move the map', () => {
    scheduler().run(({ cold, hot, expectObservable }) => {
      const status$ = locateMe({ locate: () => cold('-d|', { d: DENIED }) })({
        requests: hot('-r', { r: undefined }),
        moves: hot('---m', { m: undefined })
      });

      expectObservable(status$).toBe('-ldq', { l: LOCATING, d: DENIED, q: QUIET });
    });
  });

  it('says nothing more when the visitor moves the map again', () => {
    scheduler().run(({ cold, hot, expectObservable }) => {
      const status$ = locateMe({ locate: () => cold('-d|', { d: DENIED }) })({
        requests: hot('-r', { r: undefined }),
        moves: hot('---mm', { m: undefined })
      });

      expectObservable(status$).toBe('-ldq', { l: LOCATING, d: DENIED, q: QUIET });
    });
  });

  it('keeps telling the visitor their position is on its way while they move the map', () => {
    scheduler().run(({ hot, expectObservable }) => {
      const position$ = hot('----p', { p: NOTRE_DAME });
      const status$ = locateMe({ locate: () => position$ })({
        requests: hot('-r', { r: undefined }),
        moves: hot('--m', { m: undefined })
      });

      expectObservable(status$).toBe('-l--c', { l: LOCATING, c: CENTRED_ON_NOTRE_DAME });
    });
  });
});
