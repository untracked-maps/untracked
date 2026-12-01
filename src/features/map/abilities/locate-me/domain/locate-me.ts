import { filter, map, merge, type Observable, pairwise, scan, share, startWith, switchMap } from 'rxjs';

type Coordinates = {
  readonly longitude: number;
  readonly latitude: number;
};

type MapView = {
  readonly center: Coordinates;
  readonly zoom: number;
};

type Located = {
  readonly kind: 'located';
  readonly position: Coordinates;
};

type LocateFailure = { readonly kind: 'permission-denied' } | { readonly kind: 'position-unavailable' };

type LocateResult = Located | LocateFailure;

type Locate = () => Observable<LocateResult>;

type LocateMePorts = {
  readonly locate: Locate;
};

type LocateMeStatus =
  | { readonly kind: 'quiet' }
  | { readonly kind: 'locating' }
  | { readonly kind: 'located'; readonly view: MapView }
  | LocateFailure;

type LocateMeInputs = {
  readonly requests: Observable<void>;
  readonly moves: Observable<unknown>;
};

type Moved = { readonly kind: 'moved' };

const STREET_LEVEL = 16;

const QUIET: LocateMeStatus = { kind: 'quiet' };

const MOVED: Moved = { kind: 'moved' };

const statusOf = (result: LocateResult): LocateMeStatus =>
  result.kind === 'located' ? { kind: 'located', view: { center: result.position, zoom: STREET_LEVEL } } : result;

const quietened = (status: LocateMeStatus): LocateMeStatus => (status.kind === 'locating' ? status : QUIET);

const statusAfter = (status: LocateMeStatus, event: LocateMeStatus | Moved): LocateMeStatus =>
  event.kind === 'moved' ? quietened(status) : event;

const isChange = ([before, after]: readonly [LocateMeStatus, LocateMeStatus]): boolean => before !== after;

const locating = (): LocateMeStatus => ({ kind: 'locating' });

const locateMe =
  ({ locate }: LocateMePorts) =>
  ({ requests, moves }: LocateMeInputs): Observable<LocateMeStatus> =>
    merge(
      requests.pipe(switchMap(() => locate().pipe(map(statusOf), startWith(locating())))),
      moves.pipe(map((): Moved => MOVED))
    ).pipe(
      scan(statusAfter, QUIET),
      startWith(QUIET),
      pairwise(),
      filter(isChange),
      map(([, after]) => after),
      share()
    );

export { type Locate, type Located, type LocateMeStatus, type LocateResult, locateMe };
