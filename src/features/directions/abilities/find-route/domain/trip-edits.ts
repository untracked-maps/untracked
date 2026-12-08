import { map, merge, type Observable, scan, startWith } from 'rxjs';
import type { PlanTime } from './itinerary';
import { type ChosenEnd, swapped, type Trip, type TripTime, timed, withEnd } from './trip';

type TripEdits = {
  readonly ends: Observable<ChosenEnd>;
  readonly swaps: Observable<unknown>;
  readonly times: Observable<TripTime | undefined>;
};

const edited = (opened: Trip, { ends, swaps, times }: TripEdits, now: () => Date): Observable<Trip> =>
  merge(
    ends.pipe(
      map(
        (end) =>
          (trip: Trip): Trip =>
            withEnd(trip, end)
      )
    ),
    swaps.pipe(map(() => swapped)),
    times.pipe(
      map(
        (when) =>
          (trip: Trip): Trip =>
            timed(trip, when, now())
      )
    )
  ).pipe(
    scan((trip, edit) => edit(trip), opened),
    startWith(opened)
  );

const planTimeOf = (when: TripTime | undefined, now: () => Date): PlanTime =>
  when === undefined ? { at: now(), arriveBy: false } : { at: when.at, arriveBy: when.kind === 'arrive' };

export { edited, planTimeOf, type TripEdits };
