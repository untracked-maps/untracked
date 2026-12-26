import { defer, delay, EMPTY, filter, from, fromEvent, map, type Observable, of } from 'rxjs';
import type { ReadFragment, WriteFragment } from '../../domain/keep-view-in-url';

type ReplaceUrl = (url: string) => Promise<void>;

const locationFragment =
  (location: Pick<Location, 'hash'>): ReadFragment =>
  (): Observable<string> =>
    of(location.hash.slice(1));

const isUnknownToTheRouter = (event: Event): boolean => 'state' in event && event.state === null;

const pastedFragments =
  (target: EventTarget, location: Pick<Location, 'hash'>): ReadFragment =>
  (): Observable<string> =>
    fromEvent<Event>(target, 'popstate').pipe(
      filter(isUnknownToTheRouter),
      map(() => location.hash.slice(1)),
      delay(0)
    );

const replacedFragment =
  (replaceUrl: ReplaceUrl, isOnMap: () => boolean): WriteFragment =>
  (fragment: string): Observable<string> =>
    defer(() => (isOnMap() ? from(replaceUrl(`#${fragment}`)).pipe(map(() => fragment)) : EMPTY));

export { locationFragment, pastedFragments, replacedFragment };
