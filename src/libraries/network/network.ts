import { fromEvent, map, merge, type Observable, startWith } from 'rxjs';

type Host = EventTarget & {
  readonly navigator: Pick<Navigator, 'onLine'>;
};

const onlineIn = (host: Host): Observable<boolean> =>
  merge(fromEvent(host, 'online'), fromEvent(host, 'offline')).pipe(
    startWith(undefined),
    map(() => host.navigator.onLine)
  );

export { onlineIn };
