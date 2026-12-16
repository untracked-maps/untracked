import { catchError, defer, map, merge, type Observable, of, startWith, switchScan, take } from 'rxjs';
import { type Bike, cyclingSpeedOf } from '../../../domain/bike';
import type { Mode } from '../../../domain/mode';
import { firstDepartureOf, type Itinerary, type Plan, type PlanQuery } from './itinerary';
import { lastPointOf, manoeuvresOf } from './manoeuvres';
import type { Unrouted } from './route-choice';
import type { Coordinates, Trip } from './trip';

type Rerouting = 'asking' | Unrouted;

type Guiding = {
  readonly route: Itinerary;
  readonly at: Date;
  readonly asked: number;
  readonly off?: Coordinates;
  readonly rerouting?: Rerouting;
};

type Missed = { readonly missed: Date };

type GuidingPorts = { readonly plan: Plan; readonly now: () => Date };

type GuidingInputs = {
  readonly passes: Observable<number>;
  readonly deviations: Observable<void>;
  readonly reroutes: Observable<void>;
};

type Guided = { readonly route: Itinerary; readonly trip: Trip; readonly mode: Mode; readonly bike: Bike };

type Event = { readonly kind: 'pass'; readonly asked: number } | { readonly kind: 'deviate' } | { readonly kind: 'reroute' };

const OFF_METRES = 60;

const METRES_PER_DEGREE = 111_320;

const DEGREES_PER_HALF_TURN = 180;

const rightOf = (from: Coordinates, to: Coordinates): Coordinates => {
  const scale = Math.cos((from.latitude * Math.PI) / DEGREES_PER_HALF_TURN);
  const east = (to.longitude - from.longitude) * scale;
  const north = to.latitude - from.latitude;
  const length = Math.hypot(east, north);
  const [rightEast, rightNorth] = length === 0 ? [1, 0] : [north / length, -east / length];
  return {
    longitude: from.longitude + (rightEast * OFF_METRES) / (METRES_PER_DEGREE * scale),
    latitude: from.latitude + (rightNorth * OFF_METRES) / METRES_PER_DEGREE
  };
};

const stepsOf = ({ route }: Guiding, trip: Trip): number => manoeuvresOf(route, trip).length;

const passed = ({ route, at }: Guiding, trip: Trip, asked: number): Guiding => {
  const steps = stepsOf({ route, at, asked }, trip);
  return { route, at, asked: Math.min(Math.max(asked, 0), steps) };
};

const deviated = ({ route, at, asked }: Guiding, trip: Trip): Guiding => {
  const manoeuvre = manoeuvresOf(route, trip)[asked];
  return manoeuvre === undefined ? { route, at, asked } : { route, at, asked, off: rightOf(manoeuvre.from, manoeuvre.at) };
};

const stopAhead = ({ route, asked }: Guiding, trip: Trip): Pick<PlanQuery, 'via'> => {
  const stop = manoeuvresOf(route, trip).findIndex(({ sign }) => sign === 'stop');
  return route.stop === undefined || asked > stop ? {} : { via: route.stop.at };
};

const queryOf = (guiding: Guiding, { trip, mode, bike }: Guided, at: Date): PlanQuery => {
  const speed = mode === 'bike' ? cyclingSpeedOf(bike) : undefined;
  return { at, arriveBy: false, ...stopAhead(guiding, trip), ...(speed === undefined ? {} : { cyclingSpeed: speed }) };
};

const rerouted =
  ({ plan, now }: GuidingPorts, guided: Guided) =>
  (guiding: Guiding, off: Coordinates): Observable<Guiding> => {
    const at = now();
    return defer(() => plan(off, lastPointOf(guiding.route), guided.mode, queryOf(guiding, guided, at))).pipe(
      take(1),
      map(([route]): Guiding => (route === undefined ? { ...guiding, rerouting: 'none' } : { route, at, asked: 0 })),
      catchError(() => of<Guiding>({ ...guiding, rerouting: 'down' })),
      startWith<Guiding>({ ...guiding, rerouting: 'asking' })
    );
  };

const nextOf =
  (ports: GuidingPorts, guided: Guided) =>
  (guiding: Guiding, event: Event): Observable<Guiding> => {
    if (event.kind === 'pass') {
      return of(passed(guiding, guided.trip, event.asked));
    }
    if (event.kind === 'deviate') {
      return of(deviated(guiding, guided.trip));
    }
    return guiding.off === undefined ? of(guiding) : rerouted(ports, guided)(guiding, guiding.off);
  };

const goneOf = (route: Itinerary, now: Date): Missed | undefined => {
  const departure = firstDepartureOf(route);
  return departure === undefined || departure.getTime() >= now.getTime() ? undefined : { missed: departure };
};

const guidingOf =
  (ports: GuidingPorts, { passes, deviations, reroutes }: GuidingInputs) =>
  (guided: Guided): Observable<Guiding | Missed> =>
    defer(() => {
      const at = ports.now();
      const gone = goneOf(guided.route, at);
      if (gone !== undefined) {
        return of(gone);
      }
      const first: Guiding = { route: guided.route, at, asked: 0 };
      const events = merge(
        passes.pipe(map((asked): Event => ({ kind: 'pass', asked }))),
        deviations.pipe(map((): Event => ({ kind: 'deviate' }))),
        reroutes.pipe(map((): Event => ({ kind: 'reroute' })))
      );
      return events.pipe(switchScan(nextOf(ports, guided), first), startWith(first));
    });

export { type Guided, type Guiding, guidingOf, type Missed, type Rerouting };
