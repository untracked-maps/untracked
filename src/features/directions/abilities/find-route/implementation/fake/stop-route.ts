import { map, type Observable, of, switchMap, take } from 'rxjs';
import type { Mode } from '../../../../domain/mode';
import type { Fare, Itineraries, Itinerary, Plan, PlanQuery } from '../../domain/itinerary';
import type { Coordinates } from '../../domain/trip';

type StopEnds = {
  readonly from: Coordinates;
  readonly via: Coordinates;
  readonly to: Coordinates;
};

const CENTS = 100;

const fareOf = ({ fare: first }: Itinerary, { fare: second }: Itinerary): { readonly fare?: Fare } =>
  first === undefined || second === undefined || first.currency !== second.currency
    ? {}
    : { fare: { amount: Math.round((first.amount + second.amount) * CENTS) / CENTS, currency: first.currency } };

const joined = (first: Itinerary, second: Itinerary, at: Coordinates): Itineraries => [
  {
    departure: first.departure,
    arrival: second.arrival,
    distance: first.distance + second.distance,
    legs: [first.legs[0], ...first.legs.slice(1), ...second.legs],
    stop: { at, after: first.legs.length, resumes: second.departure },
    ...(first.traffic === undefined ? {} : { traffic: first.traffic }),
    ...fareOf(first, second)
  }
];

const firstOf = (itineraries: Observable<readonly Itinerary[]>): Observable<Itinerary | undefined> =>
  itineraries.pipe(
    take(1),
    map(([first]) => first)
  );

const NONE: readonly Itinerary[] = [];

const thenWith =
  (next: (found: Itinerary) => Observable<readonly Itinerary[]>) =>
  (found: Itinerary | undefined): Observable<readonly Itinerary[]> =>
    found === undefined ? of(NONE) : next(found);

const joinedOr = (first: Itinerary | undefined, second: Itinerary | undefined, at: Coordinates): readonly Itinerary[] =>
  first === undefined || second === undefined ? NONE : joined(first, second, at);

const throughStop =
  (plan: Plan) =>
  ({ from, via, to }: StopEnds, mode: Mode, { via: _, ...time }: PlanQuery): Observable<readonly Itinerary[]> =>
    time.arriveBy
      ? firstOf(plan(via, to, mode, time)).pipe(
          switchMap(
            thenWith((second) =>
              firstOf(plan(from, via, mode, { ...time, at: second.departure })).pipe(
                map((first) => joinedOr(first, second, via))
              )
            )
          )
        )
      : firstOf(plan(from, via, mode, time)).pipe(
          switchMap(
            thenWith((first) =>
              firstOf(plan(via, to, mode, { ...time, at: first.arrival })).pipe(map((second) => joinedOr(first, second, via)))
            )
          )
        );

export { throughStop };
