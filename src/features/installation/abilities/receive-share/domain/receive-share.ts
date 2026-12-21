import { filter, ignoreElements, type Observable, of, switchMap, take, tap } from 'rxjs';

type PrepareToReceivePorts = {
  readonly isInstalledApp: () => boolean;
  readonly installs: () => Observable<unknown>;
  readonly prepare: () => Observable<unknown>;
};

type ReceiveSharePorts = {
  readonly sharedText: () => string | undefined;
  readonly forget: () => void;
};

const prepareToReceive =
  ({ isInstalledApp, installs, prepare }: PrepareToReceivePorts) =>
  (): Observable<never> =>
    (isInstalledApp() ? prepare() : installs().pipe(take(1), switchMap(prepare))).pipe(ignoreElements());

const receiveShare =
  ({ sharedText, forget }: ReceiveSharePorts) =>
  (): Observable<string> =>
    of(sharedText()).pipe(
      filter((text) => text !== undefined),
      tap(forget)
    );

export { type PrepareToReceivePorts, prepareToReceive, type ReceiveSharePorts, receiveShare };
