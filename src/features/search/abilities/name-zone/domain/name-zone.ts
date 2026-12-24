import { catchError, combineLatest, EMPTY, exhaustMap, map, type Observable, shareReplay, startWith, take } from 'rxjs';
import type { Where } from '../../../domain/zone';
import type { FindWhere } from './where';

type LoadWhereFinder = () => Observable<FindWhere>;

type NameZonePorts = {
  readonly loadWhereFinder: LoadWhereFinder;
};

type NameZoneInputs = {
  readonly wake: Observable<void>;
  readonly query: Observable<string>;
};

const FINDS_NOTHING: FindWhere = () => undefined;

const nameZone =
  ({ loadWhereFinder }: NameZonePorts) =>
  ({ wake, query }: NameZoneInputs): Observable<Where | undefined> =>
    combineLatest([
      wake.pipe(
        exhaustMap(() => loadWhereFinder().pipe(catchError(() => EMPTY))),
        take(1),
        startWith(FINDS_NOTHING)
      ),
      query
    ]).pipe(
      map(([findWhere, typed]) => findWhere(typed)),
      startWith(undefined),
      shareReplay({ bufferSize: 1, refCount: true })
    );

export { type LoadWhereFinder, nameZone };
