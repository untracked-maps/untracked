import { catchError, EMPTY, filter, map, merge, type Observable, of, switchMap, take, takeUntil, timer } from 'rxjs';
import type { TripAsked } from './find-route';

type TripsAwaited = {
  readonly trips: Observable<TripAsked | undefined>;
  readonly opened: Observable<boolean>;
};

const UNNOTICED_WAIT = 400;

const openedOrFailed = (opened: Observable<boolean>): Observable<boolean> =>
  opened.pipe(
    catchError(() => of(true)),
    filter(Boolean)
  );

const awaitedTrips = ({ trips, opened }: TripsAwaited): Observable<void> =>
  trips.pipe(
    switchMap((asked) => (asked === undefined ? EMPTY : timer(UNNOTICED_WAIT).pipe(takeUntil(openedOrFailed(opened))))),
    map(() => undefined)
  );

const tripAwaitEnds = ({ trips, opened }: TripsAwaited): Observable<void> =>
  merge(openedOrFailed(opened), trips.pipe(filter((asked) => asked === undefined))).pipe(
    take(1),
    map(() => undefined)
  );

export { awaitedTrips, tripAwaitEnds };
