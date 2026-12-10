import { type DataTable, Given, type World } from '@cucumber/cucumber';
import { type Observable, of, throwError } from 'rxjs';
import type { Mode } from '../../domain/mode';
import type { Itineraries, Itinerary, Leg, PlanQuery, Traffic } from './domain/itinerary';
import type { Coordinates } from './domain/trip';

type Timed = { readonly minutes: number; readonly metres: number };

type ServiceWorld = World & {
  minutes?: Partial<Record<Mode, number>>;
  several?: Partial<Record<Mode, readonly [Timed, ...Timed[]]>> | undefined;
  asked?: readonly { readonly mode: Mode; readonly query: PlanQuery }[];
  rentals?: 'useless' | 'down';
  traffic?: Traffic;
};

const DEPARTURE: Date = new Date('2026-12-07T14:00:00Z');
const MINUTE: number = 60_000;
const ANY_MINUTES = 10;

const STATION = { name: 'Quai', vehiclesAvailable: 3 };

const RENTAL: NonNullable<Leg['rental']> = { systemName: 'Vélib’', url: 'https://velib.test/', from: STATION, to: STATION };

const legsThrough = (
  mode: Mode,
  from: Coordinates,
  to: Coordinates,
  { via, rental }: PlanQuery
): Pick<Itinerary, 'legs' | 'stop'> =>
  via === undefined
    ? { legs: [{ mode, path: [from, to], ...(rental === true ? { rental: RENTAL } : {}) }] }
    : {
        legs: [
          { mode, path: [from, via] },
          { mode, path: [via, to] }
        ],
        stop: { at: via, after: 1, resumes: DEPARTURE }
      };

const itinerary =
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
    const [first, ...others] = world.several?.[mode] ?? [{ minutes: world.minutes?.[mode] ?? ANY_MINUTES, metres: 1000 }];
    return of([timed(first.minutes, first.metres), ...others.map(({ minutes, metres }) => timed(minutes, metres))]);
  };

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

Given('the routes take:', function theRoutesTake(this: ServiceWorld, table: DataTable) {
  this.minutes = Object.fromEntries(table.hashes().map(({ mode, minutes }) => [mode, Number(minutes)]));
});

export { DEPARTURE, itinerary, MINUTE, type ServiceWorld };
