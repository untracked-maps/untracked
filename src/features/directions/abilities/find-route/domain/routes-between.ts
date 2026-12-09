import { map, merge, type Observable, of, scan, startWith, switchMap, take } from 'rxjs';
import { type Bike, cyclingSpeedOf } from '../../../domain/bike';
import { MODES, type Mode } from '../../../domain/mode';
import type { Itineraries, Plan, PlanQuery } from './itinerary';
import type { Found } from './route-choice';
import type { TripTime } from './trip';
import { planTimeOf } from './trip-edits';
import type { Ends } from './trip-ends';

type PlanPorts = { readonly plan: Plan; readonly now: () => Date };

const withBike = (query: PlanQuery, bike: Bike): PlanQuery => {
  const cyclingSpeed = cyclingSpeedOf(bike);
  if (bike === 'shared') {
    return { ...query, rental: true };
  }
  return cyclingSpeed === undefined ? query : { ...query, cyclingSpeed };
};

const alone = (query: PlanQuery): boolean => query.via !== undefined || query.rental === true;

const routesBetween =
  ({ plan, now }: PlanPorts, bike$: Observable<Bike>) =>
  ({ from, via, to }: Ends, when: TripTime | undefined): Observable<Found> => {
    const time = planTimeOf(when, now);
    const query = via === undefined ? time : { ...time, via };
    const asked =
      (mode: Mode) =>
      (modeQuery: PlanQuery): Observable<Found> =>
        plan(from, to, mode, modeQuery).pipe(
          take(1),
          map((itineraries): Itineraries => (alone(modeQuery) ? [itineraries[0]] : itineraries)),
          map((itineraries): Found => ({ [mode]: itineraries }))
        );
    const queryOf = (mode: Mode): Observable<PlanQuery> =>
      mode === 'bike' ? bike$.pipe(map((bike) => withBike(query, bike))) : of(query);
    return merge(...MODES.map((mode) => queryOf(mode).pipe(switchMap(asked(mode))))).pipe(
      scan((routes: Found, found: Found): Found => ({ ...routes, ...found }), {}),
      startWith({})
    );
  };

export { routesBetween };
