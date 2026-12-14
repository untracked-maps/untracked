import { catchError, defer, filter, map, merge, type Observable, of, scan, startWith, switchMap, take } from 'rxjs';
import { type Bike, cyclingSpeedOf } from '../../../domain/bike';
import { MODES, type Mode } from '../../../domain/mode';
import type { Itineraries, Itinerary, LineKind, Plan, PlanQuery } from './itinerary';
import type { Found, Unrouted, WithoutRental } from './route-choice';
import type { TripTime } from './trip';
import { planTimeOf } from './trip-edits';
import type { Ends } from './trip-ends';

type PlanPorts = { readonly plan: Plan; readonly now: () => Date };

type Answer = Itineraries | Unrouted;

type Asked = (mode: Mode, query: PlanQuery) => Observable<Answer>;

type Chosen = {
  readonly bike$: Observable<Bike>;
  readonly kinds$: Observable<readonly LineKind[]>;
  readonly retries: Observable<Mode>;
};

const withSpeed = (query: PlanQuery, bike: Bike): PlanQuery => {
  const cyclingSpeed = cyclingSpeedOf(bike);
  return cyclingSpeed === undefined ? query : { ...query, cyclingSpeed };
};

const answerOf =
  (via: PlanQuery['via']) =>
  ([first, ...others]: readonly Itinerary[]): Answer => {
    if (first === undefined) {
      return 'none';
    }
    return via === undefined ? [first, ...others] : [first];
  };

const rented = (answer: Answer): Itineraries | WithoutRental => {
  if (answer === 'down') {
    return answer;
  }
  return answer !== 'none' && answer[0].legs.some(({ rental }) => rental !== undefined) ? [answer[0]] : 'useless';
};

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
    map(rented),
    switchMap((answer) => (typeof answer === 'string' ? instead(answer) : of({ bike: answer, withoutRental: undefined })))
  );
};

const bikeFound =
  (asked: Asked, query: PlanQuery) =>
  (bike: Bike): Observable<Found> =>
    bike === 'shared'
      ? sharedBike(asked, query)
      : asked('bike', withSpeed(query, bike)).pipe(map((found): Found => ({ bike: found, withoutRental: undefined })));

const askerOf =
  (plan: Plan, { from, to }: Pick<Ends, 'from' | 'to'>): Asked =>
  (mode, modeQuery): Observable<Answer> =>
    defer(() => plan(from, to, mode, modeQuery)).pipe(
      take(1),
      map(answerOf(modeQuery.via)),
      catchError(() => of<Answer>('down'))
    );

const askedOnce =
  (asked: Asked, query: PlanQuery, { bike$, kinds$ }: Omit<Chosen, 'retries'>) =>
  (mode: Mode): Observable<Found> => {
    if (mode === 'bike') {
      return bike$.pipe(switchMap(bikeFound(asked, query)));
    }
    const asking = mode === 'transit' ? kinds$.pipe(map((transitModes) => ({ ...query, transitModes }))) : of(query);
    return asking.pipe(switchMap((modeQuery) => asked(mode, modeQuery).pipe(map((found): Found => ({ [mode]: found })))));
  };

const routesBetween =
  ({ plan, now }: PlanPorts, { retries, ...chosen }: Chosen) =>
  (ends: Ends, when: TripTime | undefined): Observable<Found> => {
    const time = planTimeOf(when, now);
    const query = ends.via === undefined ? time : { ...time, via: ends.via };
    const once = askedOnce(askerOf(plan, ends), query, chosen);
    const foundBy = (mode: Mode): Observable<Found> =>
      retries.pipe(
        filter((retried) => retried === mode),
        startWith(mode),
        switchMap(once)
      );
    return merge(...MODES.map(foundBy)).pipe(
      scan((routes: Found, found: Found): Found => ({ ...routes, ...found }), {}),
      startWith({})
    );
  };

export { routesBetween };
