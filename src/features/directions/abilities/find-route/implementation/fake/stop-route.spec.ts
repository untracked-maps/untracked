import { from, type Observable, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Fare, Itinerary, Plan, PlanQuery } from '../../domain/itinerary';
import type { Coordinates } from '../../domain/trip';
import { throughStop } from './stop-route';

const HOME: Coordinates = { longitude: 2.3499, latitude: 48.853 };
const LUNE: Coordinates = { longitude: 2.36, latitude: 48.86 };
const GARE: Coordinates = { longitude: 2.3734, latitude: 48.8443 };
const NOW = new Date('2026-12-07T14:00:00Z');
const LATER = new Date('2026-12-07T15:00:00Z');
const MINUTE = 60_000;
const ENDS = { from: HOME, via: GARE, to: LUNE };

type Asked = { readonly from: Coordinates; readonly to: Coordinates; readonly query: PlanQuery };

const tenMinutes = (start: Coordinates, end: Coordinates, { at, arriveBy }: PlanQuery): Itinerary => {
  const departure = arriveBy ? at.getTime() - 10 * MINUTE : at.getTime();
  return {
    departure: new Date(departure),
    arrival: new Date(departure + 10 * MINUTE),
    distance: 100,
    legs: [{ mode: 'walk', path: [start, end] }]
  };
};

const walking =
  (asked: Asked[]): Plan =>
  (start, end, mode, query): Observable<readonly Itinerary[]> => {
    asked.push({ from: start, to: end, query });
    return of([{ ...tenMinutes(start, end, query), legs: [{ mode, path: [start, end] }] }]);
  };

const routesOf = (plan: Plan, query: PlanQuery = { at: NOW, arriveBy: false }): readonly Itinerary[] | undefined => {
  const seen: (readonly Itinerary[])[] = [];
  throughStop(plan)(ENDS, 'walk', query).subscribe((one) => {
    seen.push(one);
  });
  return seen.at(-1);
};

const routeOf = (plan: Plan, query?: PlanQuery): Itinerary | undefined => routesOf(plan, query)?.[0];

const unroutedTo =
  (blocked: Coordinates): Plan =>
  (start, end, mode, query): Observable<readonly Itinerary[]> =>
    end === blocked ? of([]) : walking([])(start, end, mode, query);

const askedFor = (query?: PlanQuery): readonly Asked[] => {
  const asked: Asked[] = [];
  routeOf(walking(asked), query);
  return asked;
};

describe('a fake route through a stop', () => {
  it('goes to the stop, then from the stop to the destination', () => {
    expect(routeOf(walking([]))?.legs.map(({ path }) => path)).toEqual([
      [HOME, GARE],
      [GARE, LUNE]
    ]);
  });

  it('leaves the stop as soon as it reaches it', () => {
    expect(askedFor().map(({ query }) => query)).toEqual([
      { at: NOW, arriveBy: false },
      { at: new Date(NOW.getTime() + 10 * MINUTE), arriveBy: false }
    ]);
  });

  it('plans the last leg first to arrive at the time chosen', () => {
    expect(askedFor({ at: LATER, arriveBy: true }).map(({ query }) => query)).toEqual([
      { at: LATER, arriveBy: true },
      { at: new Date(LATER.getTime() - 10 * MINUTE), arriveBy: true }
    ]);
  });

  it('takes the time of both legs', () => {
    const route = routeOf(walking([]));
    expect(route === undefined ? undefined : route.arrival.getTime() - route.departure.getTime()).toBe(20 * MINUTE);
  });

  it('adds the lengths of both legs', () => {
    expect(routeOf(walking([]))?.distance).toBe(200);
  });

  it('marks where and when the route goes on after the stop', () => {
    expect(routeOf(walking([]))?.stop).toEqual({ at: GARE, after: 1, resumes: new Date(NOW.getTime() + 10 * MINUTE) });
  });

  it('counts every leg before the stop', () => {
    const plan: Plan = (start, end, mode, query) => {
      const one = tenMinutes(start, end, query);
      return of([{ ...one, legs: [one.legs[0], { mode, path: [end, end] }] }]);
    };
    expect(routeOf(plan)?.stop?.after).toBe(2);
  });

  it('asks both legs at the speed asked', () => {
    const speeds = askedFor({ at: NOW, arriveBy: true, cyclingSpeed: 5 }).map(({ query }) => query.cyclingSpeed);
    expect(speeds).toEqual([5, 5]);
  });

  it('asks neither leg through the stop again', () => {
    const vias = askedFor({ at: NOW, arriveBy: false, via: GARE }).map(({ query }) => query.via);
    expect(vias).toEqual([undefined, undefined]);
  });

  it('keeps the first answer of each leg', () => {
    const plan: Plan = (start, end, mode, query) => {
      const one: Itinerary = { ...tenMinutes(start, end, query), legs: [{ mode, path: [start, end] }] };
      return from([[one], [{ ...one, distance: 1 }]] as const);
    };
    expect(routeOf(plan)?.distance).toBe(200);
  });
});

describe('the traffic of a fake route through a stop', () => {
  it('tells the traffic of its first leg', () => {
    const plan: Plan = (start, end, _, query) =>
      of([{ ...tenMinutes(start, end, query), traffic: { kind: 'usual', level: 'heavy', hour: query.at } }]);
    expect(routeOf(plan)?.traffic).toEqual({ kind: 'usual', level: 'heavy', hour: NOW });
  });

  it('says nothing of the traffic its legs say nothing of', () => {
    expect(routeOf(walking([]))).not.toHaveProperty('traffic');
  });
});

describe('a fake route through a stop without a part', () => {
  it('finds no route when no route reaches the stop', () => {
    expect(routesOf(unroutedTo(GARE))).toEqual([]);
  });

  it('finds no route when no route leaves the stop', () => {
    expect(routesOf(unroutedTo(LUNE))).toEqual([]);
  });

  it('finds no route arriving in time when no route leaves the stop', () => {
    expect(routesOf(unroutedTo(LUNE), { at: NOW, arriveBy: true })).toEqual([]);
  });

  it('finds no route arriving in time when no route reaches the stop', () => {
    expect(routesOf(unroutedTo(GARE), { at: NOW, arriveBy: true })).toEqual([]);
  });
});

const pricedAt =
  (fares: ReadonlyMap<Coordinates, Fare>): Plan =>
  (start, end, mode, query): Observable<readonly Itinerary[]> => {
    const fare = fares.get(end);
    return of([
      { ...tenMinutes(start, end, query), legs: [{ mode, path: [start, end] }], ...(fare === undefined ? {} : { fare }) }
    ]);
  };

const euros = (amount: number): Fare => ({ amount, currency: 'EUR' });

describe('the price of a fake route through a stop', () => {
  it('adds up the prices of both parts', () => {
    expect(
      routeOf(
        pricedAt(
          new Map([
            [GARE, euros(2.55)],
            [LUNE, euros(2.05)]
          ])
        )
      )?.fare
    ).toEqual(euros(4.6));
  });

  it('has no price when the second part has none', () => {
    expect(routeOf(pricedAt(new Map([[GARE, euros(2.55)]])))).not.toHaveProperty('fare');
  });

  it('has no price when the first part has none', () => {
    expect(routeOf(pricedAt(new Map([[LUNE, euros(2.05)]])))).not.toHaveProperty('fare');
  });

  it('has no price when the parts are priced in two currencies', () => {
    const fares = new Map([
      [GARE, euros(2.55)],
      [LUNE, { amount: 2, currency: 'CHF' }]
    ]);
    expect(routeOf(pricedAt(fares))).not.toHaveProperty('fare');
  });
});
