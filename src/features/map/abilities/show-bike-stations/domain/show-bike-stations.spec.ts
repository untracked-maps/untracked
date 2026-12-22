import { concat, NEVER, type Observable, type ObservedValueOf, of, takeUntil, throwError } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import { type BikeStation, type LoadBikeNetwork, showBikeStations, takeableAt } from './show-bike-stations';

type BikeNetwork = ObservedValueOf<ReturnType<LoadBikeNetwork>>;

const RIVOLI: BikeStation = {
  id: 'rivoli',
  name: 'Rivoli',
  at: { longitude: 2.36, latitude: 48.855 },
  renting: true,
  vehicles: 5
};

const NETWORK: BikeNetwork = { name: 'Vélib’', url: 'https://www.velib-metropole.fr/', stations: [RIVOLI] };

const AREA = { west: 2, south: 48, east: 3, north: 49 };

const PARIS = { west: 2.3, south: 48.8, east: 2.4, north: 48.9 };

const DRAWN = { s: [RIVOLI], n: [] };

type Marbles = {
  readonly map?: string;
  readonly zoom?: string;
  readonly app?: string;
  readonly touched?: string;
  readonly service?: (ask: Observable<BikeNetwork>) => Observable<BikeNetwork>;
};

type Read = 'stations' | 'outages' | 'touched';

const expectRead = (read: Read, marbles: Marbles, expected: string, values: Readonly<Record<string, unknown>>): void =>
  new TestScheduler((actual, wanted) => expect(actual).toEqual(wanted)).run(({ cold, expectObservable }) => {
    const { map = 'y', zoom = 'c', app = 'y', touched = '-', service = (ask): Observable<BikeNetwork> => ask } = marbles;
    const shown = showBikeStations({
      shownBikeStations: () => cold(map, { y: true, n: false }),
      loadBikeNetwork: () => service(of(NETWORK)),
      area: AREA
    })({
      views: cold(zoom, { c: { zoom: 13.5, bounds: PARIS }, d: { zoom: 18, bounds: PARIS }, f: { zoom: 13.4, bounds: PARIS } }),
      appShown: cold(app, { y: true, n: false }),
      touched: cold(touched, { r: 'rivoli', b: 'bastille' })
    });
    expectObservable(shown[read], '^ 90s !').toBe(expected, values);
  });

const DOWN = (): Observable<BikeNetwork> => throwError(() => new Error('down'));

describe('the bike stations', () => {
  it('are drawn from zoom 13.5, then again each minute', () => {
    expectRead('stations', {}, 's 59999ms s', DRAWN);
  });

  it('are not drawn from farther', () => {
    expectRead('stations', { zoom: 'f' }, 'n', DRAWN);
  });

  it('leave with the cycling map', () => {
    expectRead('stations', { map: 'y-n' }, 's-n', DRAWN);
  });

  it('leave with the app, then come back with it', () => {
    expectRead('stations', { app: 'y-n-y' }, 's-n-s 59999ms s', DRAWN);
  });

  it('are not counted again when the visitor looks closer', () => {
    expectRead('stations', { zoom: 'c-d' }, 's 59999ms s', DRAWN);
  });

  it('leave when the service has not answered for ten seconds', () => {
    expectRead('stations', { service: () => NEVER }, '10s n 59999ms n', DRAWN);
  });

  it('are given to one who looks later without another count', () => {
    new TestScheduler((actual, wanted) => expect(actual).toEqual(wanted)).run(({ cold, hot, expectObservable }) => {
      const { stations } = showBikeStations({
        shownBikeStations: () => of(true),
        loadBikeNetwork: () => cold('--(s|)', { s: NETWORK }),
        area: AREA
      })({ views: of({ zoom: 15, bounds: PARIS }), appShown: of(true), touched: NEVER });
      stations.pipe(takeUntil(hot('---------e'))).subscribe();
      expectObservable(stations, '-----^--!').toBe('-----s', DRAWN);
    });
  });
});

describe('the area of the bike stations', () => {
  it.each([
    ['its west edge', { west: 1, east: 2 }, 's'],
    ['its east edge', { west: 3, east: 4 }, 's'],
    ['its south edge', { south: 47, north: 48 }, 's'],
    ['its north edge', { south: 49, north: 50 }, 's'],
    ['the west of it', { west: 1, east: 1.9 }, 'n'],
    ['the east of it', { west: 3.1, east: 4 }, 'n'],
    ['the south of it', { south: 47, north: 47.9 }, 'n'],
    ['the north of it', { south: 49.1, north: 50 }, 'n']
  ])('decides what a view of %s draws', (_, bounds, drawn) => {
    new TestScheduler((actual, wanted) => expect(actual).toEqual(wanted)).run(({ expectObservable }) => {
      const { stations } = showBikeStations({
        shownBikeStations: () => of(true),
        loadBikeNetwork: () => of(NETWORK),
        area: AREA
      })({ views: concat(of({ zoom: 15, bounds: { ...PARIS, ...bounds } }), NEVER), appShown: of(true), touched: NEVER });
      expectObservable(stations, '^!').toBe(drawn, DRAWN);
    });
  });
});

describe('an outage of the bike stations', () => {
  it('is told once', () => {
    expectRead('outages', { service: DOWN }, 'o', { o: true });
  });

  it('is not told again when the visitor comes back during it', () => {
    expectRead('outages', { service: DOWN, app: 'y-n-y' }, 'o', { o: true });
  });

  it('is not told while the service answers', () => {
    expectRead('outages', {}, '-', {});
  });

  it('is not told to one who does not look', () => {
    expectRead('outages', { service: DOWN, map: 'n' }, '-', {});
  });
});

describe('a bike station touched', () => {
  it('is told with the name and the site of its network', () => {
    expectRead('touched', { touched: '-r' }, '-t', { t: { station: RIVOLI, network: NETWORK } });
  });

  it('is not told once it has left the network', () => {
    expectRead('touched', { touched: '-b' }, '-', {});
  });

  it('is not told once the stations have left the map', () => {
    expectRead('touched', { touched: '---r', map: 'y-n' }, '-', {});
  });
});

describe('the bikes to take at a station', () => {
  it('are all of its bikes', () => {
    expect(takeableAt(RIVOLI)).toBe(5);
  });

  it('are none when it does not rent', () => {
    expect(takeableAt({ ...RIVOLI, renting: false })).toBe(0);
  });
});
