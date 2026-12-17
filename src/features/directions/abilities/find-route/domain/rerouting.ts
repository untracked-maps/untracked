import { catchError, defer, map, type Observable, of, startWith, take } from 'rxjs';
import { type Bike, cyclingSpeedOf } from '../../../domain/bike';
import type { Mode } from '../../../domain/mode';
import type { Itinerary, Leg, LineKind, Plan, PlanQuery, Rental } from './itinerary';
import { lastPointOf, manoeuvresOf } from './manoeuvres';
import type { Unrouted } from './route-choice';
import type { Coordinates, Trip } from './trip';

type Rerouting = 'asking' | 'useless' | Unrouted;

type Guiding = {
  readonly route: Itinerary;
  readonly at: Date;
  readonly asked: number;
  readonly off?: Coordinates;
  readonly rerouting?: Rerouting;
  readonly instead?: Itinerary;
};

type Guided = {
  readonly route: Itinerary;
  readonly trip: Trip;
  readonly mode: Mode;
  readonly bike: Bike;
  readonly lineKinds: readonly LineKind[];
};

type ReroutingPorts = { readonly plan: Plan; readonly now: () => Date };

type Asking = { readonly to: Coordinates; readonly mode: Mode; readonly query: PlanQuery; readonly rides?: Rental };

const MILLISECONDS_PER_SECOND = 1000;

const stopAhead = ({ route, asked }: Guiding, trip: Trip): Pick<PlanQuery, 'via'> => {
  const stop = manoeuvresOf(route, trip).findIndex(({ sign }) => sign === 'stop');
  return route.stop === undefined || asked > stop ? {} : { via: route.stop.at };
};

const passedSigns = ({ route, asked }: Guiding, trip: Trip): readonly string[] =>
  manoeuvresOf(route, trip)
    .slice(0, asked)
    .map(({ sign }) => sign);

const rentalAsking = (guiding: Guiding, { trip }: Guided, query: PlanQuery): Asking | undefined => {
  const rented = guiding.route.legs.find(({ rental }) => rental !== undefined);
  if (rented?.rental === undefined) {
    return undefined;
  }
  const passed = passedSigns(guiding, trip);
  if (!passed.includes('take')) {
    return { to: lastPointOf(guiding.route), mode: 'bike', query: { ...query, rental: true } };
  }
  return passed.includes('drop')
    ? { to: lastPointOf(guiding.route), mode: 'walk', query }
    : { to: lastPointOf({ ...guiding.route, legs: [rented] }), mode: 'bike', query, rides: rented.rental };
};

const askingOf = (guiding: Guiding, guided: Guided, at: Date): Asking => {
  const { trip, mode, bike, lineKinds } = guided;
  const query: PlanQuery = { at, arriveBy: false, ...stopAhead(guiding, trip) };
  const to = lastPointOf(guiding.route);
  if (mode === 'transit') {
    return { to, mode, query: { ...query, transitModes: lineKinds } };
  }
  const speed = mode === 'bike' ? cyclingSpeedOf(bike) : undefined;
  return (
    rentalAsking(guiding, guided, query) ?? { to, mode, query: speed === undefined ? query : { ...query, cyclingSpeed: speed } }
  );
};

const sumOf = (legs: readonly Leg[], key: 'duration' | 'distance'): number =>
  legs.reduce((sum, leg) => sum + (leg[key] ?? 0), 0);

const riddenOn = (planned: Itinerary, route: Itinerary, rental: Rental): Itinerary => {
  const index = route.legs.findIndex((leg) => leg.rental !== undefined);
  const after = route.legs.slice(index + 1);
  const [first, ...others] = planned.legs;
  return {
    ...planned,
    arrival: new Date(planned.arrival.getTime() + sumOf(after, 'duration') * MILLISECONDS_PER_SECOND),
    distance: planned.distance + sumOf(after, 'distance'),
    legs: [{ ...first, rental }, ...others, ...after]
  };
};

const hasLine = ({ legs }: Itinerary): boolean => legs.some(({ ride }) => ride !== undefined);

const answered = (guiding: Guiding, asking: Asking, at: Date, route: Itinerary | undefined): Guiding => {
  if (route === undefined) {
    return { ...guiding, rerouting: 'none' };
  }
  if (asking.mode === 'transit' && !hasLine(route)) {
    return { ...guiding, rerouting: 'useless', instead: route };
  }
  return asking.rides === undefined
    ? { route, at, asked: 0 }
    : { route: riddenOn(route, guiding.route, asking.rides), at, asked: 1 };
};

const rerouted =
  ({ plan, now }: ReroutingPorts, guided: Guided) =>
  (guiding: Guiding, off: Coordinates): Observable<Guiding> => {
    if (guiding.instead !== undefined) {
      return of<Guiding>({ route: guiding.instead, at: now(), asked: 0 });
    }
    const at = now();
    const asking = askingOf(guiding, guided, at);
    return defer(() => plan(off, asking.to, asking.mode, asking.query)).pipe(
      take(1),
      map(([route]): Guiding => answered(guiding, asking, at, route)),
      catchError(() => of<Guiding>({ ...guiding, rerouting: 'down' })),
      startWith<Guiding>({ ...guiding, rerouting: 'asking' })
    );
  };

export { type Guided, type Guiding, type Rerouting, rerouted };
