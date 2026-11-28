import { filter, map, type Observable, shareReplay, startWith } from 'rxjs';
import type { Located, LocateMeStatus } from './locate-me';

type Position = Located['position'];

const isLocated = (status: LocateMeStatus): status is Extract<LocateMeStatus, { readonly kind: 'located' }> =>
  status.kind === 'located';

const locatedPosition = (located: Observable<LocateMeStatus>): Observable<Position | undefined> =>
  located.pipe(
    filter(isLocated),
    map(({ view }): Position | undefined => view.center),
    startWith(undefined),
    shareReplay(1)
  );

export { locatedPosition };
