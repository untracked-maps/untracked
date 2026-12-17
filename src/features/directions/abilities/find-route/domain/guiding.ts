import { defer, map, merge, type Observable, of, startWith, switchScan } from 'rxjs';
import { firstDepartureOf, type Itinerary, type Plan } from './itinerary';
import { type Manoeuvre, manoeuvresOf } from './manoeuvres';
import { type Guided, type Guiding, rerouted } from './rerouting';
import type { Coordinates, Trip } from './trip';

type Missed = { readonly missed: Date };

type GuidingPorts = { readonly plan: Plan; readonly now: () => Date };

type GuidingInputs = {
  readonly passes: Observable<number>;
  readonly deviations: Observable<void>;
  readonly reroutes: Observable<void>;
};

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

const FIXED_SIGNS: ReadonlySet<Manoeuvre['sign']> = new Set(['board', 'alight', 'stay', 'take', 'drop']);

const leavableAt = (manoeuvre: Manoeuvre | undefined): manoeuvre is Manoeuvre =>
  manoeuvre !== undefined && !FIXED_SIGNS.has(manoeuvre.sign);

const deviated = ({ route, at, asked }: Guiding, trip: Trip): Guiding => {
  const manoeuvre = manoeuvresOf(route, trip)[asked];
  return leavableAt(manoeuvre) ? { route, at, asked, off: rightOf(manoeuvre.from, manoeuvre.at) } : { route, at, asked };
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

export type { Guided, Guiding } from './rerouting';

export { guidingOf, leavableAt, type Missed };
