import { map, merge, type Observable, scan, startWith } from 'rxjs';
import type { PlanQuery } from './itinerary';
import { type ChosenEnd, swapped, type Trip, type TripTime, timed, withEnd, withoutStop } from './trip';

type TripEdits = {
  readonly ends: Observable<ChosenEnd>;
  readonly swaps: Observable<unknown>;
  readonly times: Observable<TripTime | undefined>;
  readonly stopRemovals: Observable<unknown>;
};

type Edit = (trip: Trip) => Trip;

const toEnd =
  (end: ChosenEnd): Edit =>
  (trip: Trip): Trip =>
    withEnd(trip, end);

const toTime =
  (now: () => Date) =>
  (when: TripTime | undefined): Edit =>
  (trip: Trip): Trip =>
    timed(trip, when, now());

const edited = (opened: Trip, { ends, swaps, times, stopRemovals }: TripEdits, now: () => Date): Observable<Trip> =>
  merge(
    ends.pipe(map(toEnd)),
    swaps.pipe(map((): Edit => swapped)),
    stopRemovals.pipe(map((): Edit => withoutStop)),
    times.pipe(map(toTime(now)))
  ).pipe(
    scan((trip, edit) => edit(trip), opened),
    startWith(opened)
  );

const planTimeOf = (when: TripTime | undefined, now: () => Date): PlanQuery =>
  when === undefined ? { at: now(), arriveBy: false } : { at: when.at, arriveBy: when.kind === 'arrive' };

export { edited, planTimeOf, type TripEdits };
