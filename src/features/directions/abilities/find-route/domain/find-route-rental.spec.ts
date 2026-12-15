import { from, NEVER, type Observable, of, throwError } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Bike } from '../../../domain/bike';
import type { Mode } from '../../../domain/mode';
import { type Directions, findRoute, type TripAsked } from './find-route';
import type { Itineraries, Itinerary, PlanQuery } from './itinerary';

type Service = 'renting' | 'useless' | 'down';

type Asked = { readonly mode: Mode; readonly query: PlanQuery };

type Watched = { readonly seen: readonly Directions[]; readonly asked: readonly Asked[] };

const STOP = { longitude: 2.37, latitude: 48.84 };
const HOME = { longitude: 2.35, latitude: 48.85 };
const BAKERY = { longitude: 2.36, latitude: 48.86 };
const TO_BAKERY: TripAsked = {
  trip: { from: { kind: 'position' }, to: { kind: 'point', name: 'Boulangerie', at: BAKERY } },
  mode: 'bike'
};
const THROUGH_STOP: TripAsked = {
  trip: { ...TO_BAKERY.trip, via: { kind: 'point', name: 'Gare', at: STOP } },
  mode: 'bike'
};
const TODAY = new Date('2026-12-09T10:00:00Z');
const MINUTES = 60_000;
const STATION = { name: 'Quai', vehiclesAvailable: 3 };
const RENTAL = { systemName: 'Vélib’', url: 'https://velib.test/', from: STATION, to: STATION };

const legsOf = (mode: Mode, query: PlanQuery, service: Service): Itinerary['legs'] =>
  query.rental === true && service === 'renting'
    ? [
        { mode: 'walk', path: [HOME, BAKERY] },
        { mode, path: [HOME, BAKERY], rental: RENTAL }
      ]
    : [{ mode, path: [HOME, BAKERY] }];

const twoRoutes = (mode: Mode, query: PlanQuery, service: Service): Itineraries => [
  {
    departure: query.at,
    arrival: new Date(query.at.getTime() + 9 * MINUTES),
    distance: 2000,
    legs: legsOf(mode, query, service)
  },
  {
    departure: query.at,
    arrival: new Date(query.at.getTime() + 12 * MINUTES),
    distance: 2400,
    legs: legsOf(mode, query, service)
  }
];

const answer = (mode: Mode, query: PlanQuery, service: Service): Observable<Itineraries> =>
  query.rental === true && service === 'down'
    ? throwError(() => new Error('The Vélib’ service does not answer'))
    : of(twoRoutes(mode, query, service));

const QUIET = {
  ends: NEVER,
  swaps: NEVER,
  modes: NEVER,
  names: NEVER,
  ranks: NEVER,
  details: NEVER,
  departures: NEVER,
  steps: NEVER,
  lineKinds: NEVER,
  times: NEVER,
  stopRemovals: NEVER,
  retries: NEVER,
  guides: NEVER,
  passes: NEVER,
  deviations: NEVER,
  reroutes: NEVER
};

const watched = (service: Service, bikes: Observable<Bike> = of('shared'), trip: TripAsked = TO_BAKERY): Watched => {
  const asked: Asked[] = [];
  const seen: Directions[] = [];
  const plan = (_from: unknown, _to: unknown, mode: Mode, query: PlanQuery): Observable<Itineraries> => {
    asked.push({ mode, query });
    return answer(mode, query, service);
  };
  const kept = (): Observable<undefined> => of(undefined);
  findRoute({ plan, keptMode: kept, keptBike: kept, now: () => TODAY, locate: () => of({ kind: 'located', position: HOME }) })({
    ...QUIET,
    trips: of(trip),
    bikes
  }).subscribe((one) => {
    seen.push(one);
  });
  return { asked, seen };
};

const lastShown = (service: Service, bikes?: Observable<Bike>, trip?: TripAsked): Directions | undefined =>
  watched(service, bikes, trip).seen.at(-1);

const lastBikeQuery = (service: Service, bikes?: Observable<Bike>, trip?: TripAsked): PlanQuery | undefined =>
  watched(service, bikes, trip).asked.findLast(({ mode }) => mode === 'bike')?.query;

describe('find a route on a Vélib’', () => {
  it('asks a Vélib’ as a shared bike', () => {
    expect(lastBikeQuery('renting')).toMatchObject({ rental: true });
  });

  it('asks the visitor’s own bike without a shared bike', () => {
    expect(lastBikeQuery('renting', of('electric'))?.rental).toBeUndefined();
  });

  it('keeps a single route for a Vélib’', () => {
    expect(lastShown('renting')).toMatchObject({ others: [] });
  });

  it('shows the route ridden on a Vélib’', () => {
    expect(lastShown('renting')).toMatchObject({ routes: { bike: { legs: [{ mode: 'walk' }, { rental: RENTAL }] } } });
  });

  it('says nothing of a Vélib’ giving way when one is taken', () => {
    expect(lastShown('renting')).not.toHaveProperty('withoutRental');
  });
});

describe('find a route on the visitor’s own bike when no Vélib’ can be taken', () => {
  it('asks the visitor’s own bike when the service finds no Vélib’ of use', () => {
    expect(lastBikeQuery('useless')).not.toHaveProperty('rental');
  });

  it('says the Vélib’ was of no use', () => {
    expect(lastShown('useless')).toMatchObject({ withoutRental: 'useless' });
  });

  it('keeps the other routes of the visitor’s own bike', () => {
    expect(lastShown('useless')).toMatchObject({ others: [{ rank: 1 }] });
  });

  it('asks the visitor’s own bike at the usual speed', () => {
    expect(lastBikeQuery('useless')).not.toHaveProperty('cyclingSpeed');
  });

  it('asks the visitor’s own bike when the Vélib’ service does not answer', () => {
    expect(lastBikeQuery('down')).not.toHaveProperty('rental');
  });

  it('says the Vélib’ service did not answer', () => {
    expect(lastShown('down')).toMatchObject({ withoutRental: 'down' });
  });

  it('asks no Vélib’ for a trip with a stop', () => {
    expect(watched('renting', of('shared'), THROUGH_STOP).asked.some(({ query }) => query.rental === true)).toBe(false);
  });

  it('says a trip with a stop takes no Vélib’', () => {
    expect(lastShown('renting', of('shared'), THROUGH_STOP)).toMatchObject({ withoutRental: 'stop' });
  });

  it('says nothing of a Vélib’ once the visitor chooses their own bike', () => {
    expect(lastShown('useless', from<Bike[]>(['shared', 'regular']))).not.toHaveProperty('withoutRental');
  });
});
