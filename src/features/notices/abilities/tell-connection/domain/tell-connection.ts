import { distinctUntilChanged, map, type Observable, skipWhile } from 'rxjs';

type Connection = 'lost' | 'restored';

type TellConnectionPorts = {
  readonly online: () => Observable<boolean>;
};

const tellConnection =
  ({ online }: TellConnectionPorts) =>
  (): Observable<Connection> =>
    online().pipe(
      distinctUntilChanged(),
      skipWhile(Boolean),
      map((isOnline: boolean) => (isOnline ? 'restored' : 'lost'))
    );

export { tellConnection };
