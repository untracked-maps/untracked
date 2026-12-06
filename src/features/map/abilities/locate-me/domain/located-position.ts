import { filter, map, type Observable, shareReplay, startWith } from 'rxjs';
import type { Coordinates } from './follow-visitor';
import { isFollowed, type LocateMeStatus } from './locate-me';

const locatedPosition = (statuses: Observable<LocateMeStatus>): Observable<Coordinates | undefined> =>
  statuses.pipe(
    filter(isFollowed),
    map(({ view }): Coordinates | undefined => view.center),
    startWith(undefined),
    shareReplay(1)
  );

export { locatedPosition };
