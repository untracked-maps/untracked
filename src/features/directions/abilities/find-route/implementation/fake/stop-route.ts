import { map, type Observable, switchMap, take } from 'rxjs';
import type { Mode } from '../../../../domain/mode';
import type { Itineraries, Itinerary, Plan, PlanQuery } from '../../domain/itinerary';
import type { Coordinates } from '../../domain/trip';

type StopEnds = {
  readonly from: Coordinates;
  readonly via: Coordinates;
  readonly to: Coordinates;
};

const joined = (first: Itinerary, second: Itinerary, at: Coordinates): Itineraries => [
  {
    departure: first.departure,
    arrival: second.arrival,
    distance: first.distance + second.distance,
    legs: [first.legs[0], ...first.legs.slice(1), ...second.legs],
    stop: { at, after: first.legs.length, resumes: second.departure },
    ...(first.traffic === undefined ? {} : { traffic: first.traffic })
  }
];

const firstOf = (itineraries: Observable<Itineraries>): Observable<Itinerary> =>
  itineraries.pipe(
    take(1),
    map(([first]) => first)
  );

const throughStop =
  (plan: Plan) =>
  ({ from, via, to }: StopEnds, mode: Mode, { via: _, ...time }: PlanQuery): Observable<Itineraries> =>
    time.arriveBy
      ? firstOf(plan(via, to, mode, time)).pipe(
          switchMap((second) =>
            firstOf(plan(from, via, mode, { ...time, at: second.departure })).pipe(map((first) => joined(first, second, via)))
          )
        )
      : firstOf(plan(from, via, mode, time)).pipe(
          switchMap((first) =>
            firstOf(plan(via, to, mode, { ...time, at: first.arrival })).pipe(map((second) => joined(first, second, via)))
          )
        );

export { throughStop };
