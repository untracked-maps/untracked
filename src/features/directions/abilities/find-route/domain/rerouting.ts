import { catchError, defer, map, type Observable, of, startWith, take } from 'rxjs';
import { type Bike, cyclingSpeedOf } from '../../../domain/bike';
import type { Mode } from '../../../domain/mode';
import type { Itinerary, Plan, PlanQuery } from './itinerary';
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

type Guided = { readonly route: Itinerary; readonly trip: Trip; readonly mode: Mode; readonly bike: Bike };

type ReroutingPorts = { readonly plan: Plan; readonly now: () => Date };

const stopAhead = ({ route, asked }: Guiding, trip: Trip): Pick<PlanQuery, 'via'> => {
  const stop = manoeuvresOf(route, trip).findIndex(({ sign }) => sign === 'stop');
  return route.stop === undefined || asked > stop ? {} : { via: route.stop.at };
};

const queryOf = (guiding: Guiding, { trip, mode, bike }: Guided, at: Date): PlanQuery => {
  const speed = mode === 'bike' ? cyclingSpeedOf(bike) : undefined;
  return { at, arriveBy: false, ...stopAhead(guiding, trip), ...(speed === undefined ? {} : { cyclingSpeed: speed }) };
};

const rerouted =
  ({ plan, now }: ReroutingPorts, guided: Guided) =>
  (guiding: Guiding, off: Coordinates): Observable<Guiding> => {
    const at = now();
    return defer(() => plan(off, lastPointOf(guiding.route), guided.mode, queryOf(guiding, guided, at))).pipe(
      take(1),
      map(([route]): Guiding => (route === undefined ? { ...guiding, rerouting: 'none' } : { route, at, asked: 0 })),
      catchError(() => of<Guiding>({ ...guiding, rerouting: 'down' })),
      startWith<Guiding>({ ...guiding, rerouting: 'asking' })
    );
  };

export { type Guided, type Guiding, type Rerouting, rerouted };
