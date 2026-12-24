import { type DataTable, Given, type World } from '@cucumber/cucumber';
import { type Observable, of, throwError } from 'rxjs';
import type { Mode } from '../../domain/mode';
import type { Alert, Fare, Itineraries, Itinerary, Leg, LineKind, PlanQuery, Ride, Traffic } from './domain/itinerary';
import type { Coordinates } from './domain/trip';
import { rentedBetween } from './find-route-rental.steps';

type Timed = { readonly minutes: number; readonly metres: number };

type TransitRoute = {
  readonly leaves: number;
  readonly minutes: number;
  readonly lines: readonly string[];
  readonly fare?: Fare;
  readonly transfer?: number;
};

type LineAlert = Alert & { readonly line: string };

type LineStation = Pick<Ride, 'entrance' | 'exit' | 'board'> & { readonly line: string };

type ServiceWorld = World & {
  alerts?: readonly LineAlert[];
  stations?: readonly LineStation[];
  transit?: readonly [TransitRoute, ...TransitRoute[]] | undefined;
  minutes?: Partial<Record<Mode, number>>;
  several?: Partial<Record<Mode, readonly [Timed, ...Timed[]]>> | undefined;
  asked?: readonly { readonly mode: Mode; readonly query: PlanQuery }[];
  rentals?: 'useless' | 'down';
  traffic?: Traffic;
};

const DEPARTURE: Date = new Date('2026-12-07T14:00:00Z');
const MINUTE: number = 60_000;
const ANY_MINUTES: Readonly<Record<Mode, number>> = { walk: 60, bike: 10, transit: 10, car: 10 };

const KINDS: ReadonlyMap<string, LineKind> = new Map([
  ['M', 'subway'],
  ['RER', 'rail'],
  ['T', 'tram'],
  ['Bus', 'bus']
]);

type Riding = {
  readonly line: string;
  readonly departure: Date;
  readonly arrival: Date;
  readonly alerts: readonly LineAlert[];
  readonly stations: readonly LineStation[];
};

const rideOn = ({ line, departure, arrival, alerts, stations }: Riding, from: Coordinates, to: Coordinates): Leg => {
  const [prefix = '', name = ''] = line.split(' ');
  const told = alerts.filter((alert) => alert.line === line).map(({ line: _, ...alert }) => alert);
  const { line: __, ...station } = stations.find((given) => given.line === line) ?? { line };
  return {
    mode: 'transit',
    path: [from, to],
    ride: {
      line: { kind: KINDS.get(prefix) ?? 'bus', name, color: '000000', textColor: 'FFFFFF' },
      from: 'Quai',
      to: 'Gare',
      headsign: 'Terminus',
      departure,
      arrival,
      stops: [],
      ...station,
      ...(told.length === 0 ? {} : { alerts: told })
    }
  };
};

const transferWalk = (at: Coordinates, minutes: number): Leg => ({ mode: 'walk', path: [at, at], duration: minutes * 60 });

type Asked = Pick<Riding, 'alerts' | 'stations'> & { readonly at: Date; readonly via: Coordinates | undefined };

const LEGS_BEFORE_THE_STOP = 2;

const transitRoutes = (
  [first, ...others]: readonly [TransitRoute, ...TransitRoute[]],
  from: Coordinates,
  to: Coordinates,
  { at, via, ...given }: Asked
): Itineraries => {
  const routeOf = ({ leaves, minutes, lines, fare, transfer }: TransitRoute): Itinerary => {
    const departure = new Date(at.getTime() + leaves * MINUTE);
    const arrival = new Date(departure.getTime() + minutes * MINUTE);
    return {
      departure,
      arrival,
      distance: 1000,
      legs: [
        { mode: 'walk', path: [from, to] },
        ...lines.flatMap((line, index): readonly Leg[] => [
          ...(index === 0 || transfer === undefined ? [] : [transferWalk(to, transfer)]),
          rideOn({ line, departure, arrival, ...given }, from, to)
        ])
      ],
      ...(via === undefined ? {} : { stop: { at: via, after: LEGS_BEFORE_THE_STOP, resumes: departure } }),
      ...(fare === undefined ? {} : { fare })
    };
  };
  return [routeOf(first), ...others.map(routeOf)];
};

const transitRouteOf = ({ leaves, minutes, lines = '', fare = '', transfer = '' }: Record<string, string>): TransitRoute => {
  const route = {
    leaves: Number(leaves),
    minutes: Number(minutes),
    lines: lines === '' ? [] : lines.split(' > '),
    ...(transfer === '' ? {} : { transfer: Number(transfer) })
  };
  const [amount = '', currency = ''] = fare.split(' ');
  return fare === '' ? route : { ...route, fare: { amount: Number(amount), currency } };
};

const legsThrough = (
  mode: Mode,
  from: Coordinates,
  to: Coordinates,
  { via, rental }: PlanQuery
): Pick<Itinerary, 'legs' | 'stop'> =>
  via === undefined
    ? { legs: rental === true ? rentedBetween(from, to) : [{ mode, path: [from, to] }] }
    : {
        legs: [
          { mode, path: [from, via] },
          { mode, path: [via, to] }
        ],
        stop: { at: via, after: 1, resumes: DEPARTURE }
      };

const plainItinerary =
  (world: ServiceWorld) =>
  (from: Coordinates, to: Coordinates, mode: Mode, query: PlanQuery): Observable<Itineraries> => {
    const { at, arriveBy, rental } = query;
    world.asked = [...(world.asked ?? []), { mode, query }];
    if (rental === true && world.rentals === 'down') {
      return throwError(() => new Error('The Vélib’ service does not answer'));
    }
    const kept = rental === true && world.rentals === 'useless' ? { ...query, rental: false } : query;
    const timed = (minutes: number, distance: number): Itinerary => {
      const departure = arriveBy ? at.getTime() - minutes * MINUTE : at.getTime();
      return {
        departure: new Date(departure),
        arrival: new Date(departure + minutes * MINUTE),
        distance,
        ...legsThrough(mode, from, to, kept),
        ...(mode === 'car' && world.traffic !== undefined ? { traffic: world.traffic } : {})
      };
    };
    const [first, ...others] = world.several?.[mode] ?? [{ minutes: world.minutes?.[mode] ?? ANY_MINUTES[mode], metres: 1000 }];
    return of([timed(first.minutes, first.metres), ...others.map(({ minutes, metres }) => timed(minutes, metres))]);
  };

const transitAsked =
  (world: ServiceWorld, routes: readonly [TransitRoute, ...TransitRoute[]]) =>
  (from: Coordinates, to: Coordinates, query: PlanQuery): Observable<Itineraries> => {
    world.asked = [...(world.asked ?? []), { mode: 'transit', query }];
    const { at, via } = query;
    return of(transitRoutes(routes, from, to, { at, via, alerts: world.alerts ?? [], stations: world.stations ?? [] }));
  };

const itinerary =
  (world: ServiceWorld) =>
  (from: Coordinates, to: Coordinates, mode: Mode, query: PlanQuery): Observable<Itineraries> =>
    mode === 'transit' && world.transit !== undefined
      ? transitAsked(world, world.transit)(from, to, query)
      : plainItinerary(world)(from, to, mode, query);

const routesTake = (mode: Mode) =>
  function theRoutesTake(this: ServiceWorld, table: DataTable): void {
    const [first, ...others] = table
      .hashes()
      .map(({ minutes, metres }) => ({ minutes: Number(minutes), metres: Number(metres) }));
    this.several = first === undefined ? this.several : { ...this.several, [mode]: [first, ...others] };
  };

Given('the routes on foot take:', routesTake('walk'));

Given('the routes by bike take:', routesTake('bike'));

Given("the service finds no Vélib' of use on the trip", function theServiceFindsNoRental(this: ServiceWorld) {
  this.rentals = 'useless';
});

Given("the Vélib' service does not answer", function theRentalServiceDoesNotAnswer(this: ServiceWorld) {
  this.rentals = 'down';
});

Given('the routes by transit are:', function theRoutesByTransitAre(this: ServiceWorld, table: DataTable) {
  const [first, ...others] = table.hashes().map(transitRouteOf);
  this.transit = first === undefined ? this.transit : [first, ...others];
});

Given('the routes take:', function theRoutesTake(this: ServiceWorld, table: DataTable) {
  this.minutes = Object.fromEntries(table.hashes().map(({ mode, minutes }) => [mode, Number(minutes)]));
});

export { DEPARTURE, itinerary, type LineAlert, type LineStation, MINUTE, type ServiceWorld };
