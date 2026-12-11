import { catchError, defer, map, merge, type Observable, of, scan, startWith, switchMap, take } from 'rxjs';
import { type Bike, cyclingSpeedOf } from '../../../domain/bike';
import { MODES, type Mode } from '../../../domain/mode';
import type { Itineraries, LineKind, Plan, PlanQuery } from './itinerary';
import type { Found, WithoutRental } from './route-choice';
import type { TripTime } from './trip';
import { planTimeOf } from './trip-edits';
import type { Ends } from './trip-ends';

type PlanPorts = { readonly plan: Plan; readonly now: () => Date };

type Asked = (mode: Mode, query: PlanQuery) => Observable<Itineraries>;

type Chosen = { readonly bike$: Observable<Bike>; readonly kinds$: Observable<readonly LineKind[]> };

const withSpeed = (query: PlanQuery, bike: Bike): PlanQuery => {
  const cyclingSpeed = cyclingSpeedOf(bike);
  return cyclingSpeed === undefined ? query : { ...query, cyclingSpeed };
};

const rented = (itineraries: Itineraries): Itineraries | undefined =>
  itineraries[0].legs.some(({ rental }) => rental !== undefined) ? [itineraries[0]] : undefined;

const ownBike =
  (asked: Asked, query: PlanQuery) =>
  (withoutRental: WithoutRental): Observable<Found> =>
    asked('bike', query).pipe(map((bike): Found => ({ bike, withoutRental })));

const sharedBike = (asked: Asked, query: PlanQuery): Observable<Found> => {
  const instead = ownBike(asked, query);
  if (query.via !== undefined) {
    return instead('stop');
  }
  return asked('bike', { ...query, rental: true }).pipe(
    map((itineraries): Itineraries | WithoutRental => rented(itineraries) ?? 'useless'),
    catchError(() => of<WithoutRental>('down')),
    switchMap((answer) => (typeof answer === 'string' ? instead(answer) : of({ bike: answer, withoutRental: undefined })))
  );
};

const bikeFound =
  (asked: Asked, query: PlanQuery) =>
  (bike: Bike): Observable<Found> =>
    bike === 'shared'
      ? sharedBike(asked, query)
      : asked('bike', withSpeed(query, bike)).pipe(map((found): Found => ({ bike: found, withoutRental: undefined })));

const routesBetween =
  ({ plan, now }: PlanPorts, { bike$, kinds$ }: Chosen) =>
  ({ from, via, to }: Ends, when: TripTime | undefined): Observable<Found> => {
    const time = planTimeOf(when, now);
    const query = via === undefined ? time : { ...time, via };
    const asked: Asked = (mode, modeQuery) =>
      defer(() => plan(from, to, mode, modeQuery)).pipe(
        take(1),
        map((itineraries): Itineraries => (modeQuery.via === undefined ? itineraries : [itineraries[0]]))
      );
    const foundBy = (mode: Mode): Observable<Found> => {
      if (mode === 'bike') {
        return bike$.pipe(switchMap(bikeFound(asked, query)));
      }
      const asking = mode === 'transit' ? kinds$.pipe(map((transitModes) => ({ ...query, transitModes }))) : of(query);
      return asking.pipe(switchMap((modeQuery) => asked(mode, modeQuery).pipe(map((found): Found => ({ [mode]: found })))));
    };
    return merge(...MODES.map(foundBy)).pipe(
      scan((routes: Found, found: Found): Found => ({ ...routes, ...found }), {}),
      startWith({})
    );
  };

export { routesBetween };
