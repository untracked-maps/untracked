import { EMPTY, filter, map, merge, type Observable, switchMap, take, takeUntil, timer } from 'rxjs';
import type { TripAsked } from './find-route';

type TripsAwaited = {
  readonly trips: Observable<TripAsked | undefined>;
  readonly opened: Observable<boolean>;
};

const UNNOTICED_WAIT = 400;

const awaitedTrips = ({ trips, opened }: TripsAwaited): Observable<void> => {
  const opening = opened.pipe(filter(Boolean));
  return trips.pipe(
    switchMap((asked) => (asked === undefined ? EMPTY : timer(UNNOTICED_WAIT).pipe(takeUntil(opening)))),
    map(() => undefined)
  );
};

const tripAwaitEnds = ({ trips, opened }: TripsAwaited): Observable<void> =>
  merge(opened.pipe(filter(Boolean)), trips.pipe(filter((asked) => asked === undefined))).pipe(
    take(1),
    map(() => undefined)
  );

export { awaitedTrips, tripAwaitEnds };
