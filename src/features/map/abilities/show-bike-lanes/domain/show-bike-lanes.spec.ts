import { BehaviorSubject, EMPTY, NEVER, type Observable, of, throwError } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import { type BikeLane, showBikeLanes } from './show-bike-lanes';
import type { Bounds } from './squares';

const scheduler = (): TestScheduler => new TestScheduler((actual, expected) => expect(actual).toEqual(expected));

const paletteOf = (shown: Observable<boolean>, palette: Observable<string>): Observable<string | undefined> =>
  showBikeLanes({ shownBikeLanes: () => shown, loadBikeLanesIn: () => EMPTY })({ palette, views: NEVER }).palette;

describe('show bike lanes', () => {
  it('draws no bike lanes until they are shown', () => {
    scheduler().run(({ cold, expectObservable }) => {
      const palette$ = paletteOf(cold('h', { h: false }), cold('l', { l: 'light' }));

      expectObservable(palette$).toBe('n', { n: undefined });
    });
  });

  it('draws the bike lanes in the palette of the map once they are shown', () => {
    scheduler().run(({ cold, expectObservable }) => {
      const palette$ = paletteOf(cold('h-s', { h: false, s: true }), cold('l', { l: 'light' }));

      expectObservable(palette$).toBe('n-l', { n: undefined, l: 'light' });
    });
  });

  it('draws the bike lanes in the new palette when the map changes its palette', () => {
    scheduler().run(({ cold, expectObservable }) => {
      const palette$ = paletteOf(cold('s', { s: true }), cold('l-d', { l: 'light', d: 'dark' }));

      expectObservable(palette$).toBe('l-d', { l: 'light', d: 'dark' });
    });
  });

  it('stays hidden when the map changes its palette', () => {
    scheduler().run(({ cold, expectObservable }) => {
      const palette$ = paletteOf(cold('h', { h: false }), cold('l-d', { l: 'light', d: 'dark' }));

      expectObservable(palette$).toBe('n', { n: undefined });
    });
  });

  it('stops drawing the bike lanes once they are hidden', () => {
    scheduler().run(({ cold, expectObservable }) => {
      const palette$ = paletteOf(cold('s-h', { h: false, s: true }), cold('l', { l: 'light' }));

      expectObservable(palette$).toBe('l-n', { n: undefined, l: 'light' });
    });
  });
});

const laneFrom = (west: number): BikeLane => ({
  kind: 'track',
  path: [
    [west, 48.86],
    [west, 48.87]
  ]
});

const PARIS = { west: 2.31, south: 48.86, east: 2.39, north: 48.89 };

const VIEWS = {
  p: { zoom: 11, bounds: PARIS },
  e: { zoom: 11, bounds: { ...PARIS, west: 2.41, east: 2.49 } },
  f: { zoom: 10.9, bounds: PARIS }
};

const ONE = laneFrom(2.3);

const OTHER = laneFrom(2.4);

const lanesSeen = (
  views: string,
  load: (bounds: Bounds, asks: number) => Observable<readonly BikeLane[]>,
  shown: Observable<boolean> = of(true)
): ((values: Readonly<Record<string, readonly BikeLane[]>>, expected: string) => void) => {
  const asks = new BehaviorSubject(0);
  return (values, expected) =>
    scheduler().run(({ cold, expectObservable }) => {
      const { lanes } = showBikeLanes({
        shownBikeLanes: () => shown,
        loadBikeLanesIn: (bounds) => {
          asks.next(asks.value + 1);
          return load(bounds, asks.value);
        }
      })({ palette: NEVER, views: cold(views, VIEWS) });

      expectObservable(lanes).toBe(expected, values);
    });
};

const fromTheWest = ({ west }: Bounds): Observable<readonly BikeLane[]> => of([laneFrom(west)]);

describe('the bike lanes of the area looked at', () => {
  it('are drawn from zoom 11', () => {
    lanesSeen('p', fromTheWest)({ o: [ONE] }, 'o');
  });

  it('are not asked for from farther', () => {
    lanesSeen('f', fromTheWest)({}, '-');
  });

  it('are not asked for while they are hidden', () => {
    lanesSeen('p', fromTheWest, of(false))({}, '-');
  });

  it('add to those of the areas already seen', () => {
    lanesSeen('p-e', fromTheWest)({ o: [ONE], b: [ONE, OTHER] }, 'o-b');
  });

  it('are asked for only once for each area', () => {
    lanesSeen('p-p-e', fromTheWest)({ o: [ONE], b: [ONE, OTHER] }, 'o---b');
  });

  it('are asked for again at the next move after a failure', () => {
    lanesSeen('p-p', (_, asks) => (asks === 1 ? throwError(() => new Error('down')) : of([ONE])))({ o: [ONE] }, '--o');
  });

  it('are not drawn again after an area without any', () => {
    lanesSeen('p-e', ({ west }) => of(west < 2.4 ? [ONE] : []))({ o: [ONE] }, 'o');
  });

  it('are not asked for twice while they load', () => {
    lanesSeen('p-p', (_, asks) => (asks === 1 ? NEVER : of([ONE])))({}, '-');
  });

  it('are given at once to a map drawn later', () => {
    scheduler().run(({ cold, expectObservable }) => {
      const { lanes } = showBikeLanes({ shownBikeLanes: () => of(true), loadBikeLanesIn: fromTheWest })({
        palette: NEVER,
        views: cold('p-e', VIEWS)
      });
      lanes.subscribe();

      expectObservable(lanes, '----^').toBe('----b', { b: [ONE, OTHER] });
    });
  });
});
