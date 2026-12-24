import { distinctUntilChanged, EMPTY, filter, map, merge, type Observable, pairwise, switchMap, take, takeUntil } from 'rxjs';
import type { TripAsked } from './find-route';

type AroundTheTrip = {
  readonly sheet: Observable<unknown>;
  readonly opened: Observable<unknown>;
};

type TripsAsked = {
  readonly trips: Observable<TripAsked | undefined>;
  readonly directing: Observable<boolean>;
  readonly elsewhere: Observable<unknown>;
};

const turnedElsewhere = ({ sheet, opened }: AroundTheTrip): Observable<void> =>
  merge(
    opened,
    sheet.pipe(
      distinctUntilChanged(),
      pairwise(),
      filter(([before]) => before !== undefined)
    )
  ).pipe(map(() => undefined));

const givenUpTrips = ({ trips, directing, elsewhere }: TripsAsked): Observable<void> =>
  trips.pipe(
    switchMap((asked) => (asked === undefined ? EMPTY : elsewhere.pipe(takeUntil(directing.pipe(filter(Boolean))), take(1)))),
    map(() => undefined)
  );

export { givenUpTrips, turnedElsewhere };
