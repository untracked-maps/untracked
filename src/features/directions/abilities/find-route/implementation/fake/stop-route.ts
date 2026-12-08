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
    stop: { at, after: first.legs.length, resumes: second.departure }
  }
];

const firstOf = (itineraries: Observable<Itineraries>): Observable<Itinerary> =>
  itineraries.pipe(
    take(1),
    map(([first]) => first)
  );

const throughStop =
  (plan: Plan) =>
  ({ from, via, to }: StopEnds, mode: Mode, time: PlanQuery): Observable<Itineraries> =>
    time.arriveBy
      ? firstOf(plan(via, to, mode, { at: time.at, arriveBy: true })).pipe(
          switchMap((second) =>
            firstOf(plan(from, via, mode, { at: second.departure, arriveBy: true })).pipe(
              map((first) => joined(first, second, via))
            )
          )
        )
      : firstOf(plan(from, via, mode, { at: time.at, arriveBy: false })).pipe(
          switchMap((first) =>
            firstOf(plan(via, to, mode, { at: first.arrival, arriveBy: false })).pipe(
              map((second) => joined(first, second, via))
            )
          )
        );

export { throughStop };
