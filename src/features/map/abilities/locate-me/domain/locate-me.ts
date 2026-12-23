import {
  connect,
  exhaustMap,
  filter,
  map,
  merge,
  type Observable,
  of,
  pairwise,
  scan,
  share,
  startWith,
  switchMap,
  take
} from 'rxjs';
import {
  type Coordinates,
  type Follow,
  type Followed,
  followVisitor,
  type Heading,
  KEPT,
  type Lost,
  type Sighting
} from './follow-visitor';

type Located = {
  readonly kind: 'located';
  readonly position: Coordinates;
};

type LocateFailure = { readonly kind: Lost };

type LocateResult = Located | LocateFailure;

type Locate = () => Observable<LocateResult>;

type LocateMePorts = {
  readonly locate: Locate;
  readonly heading: Heading;
};

type LocateMeStatus = { readonly kind: 'quiet' } | { readonly kind: 'locating' } | Followed | LocateFailure;

type OpeningView = {
  readonly center: Coordinates;
  readonly zoom: number;
};

type LocateMeInputs = {
  readonly requests: Observable<number>;
  readonly norths: Observable<unknown>;
  readonly interruptions: Observable<unknown>;
  readonly openings: Observable<OpeningView>;
};

type Moved = { readonly kind: 'moved' };

const STREET_LEVEL = 16;
const QUIET: LocateMeStatus = { kind: 'quiet' };
const MOVED: Moved = { kind: 'moved' };

const isLocated = (result: LocateResult): result is Located => result.kind === 'located';

const sightingAfter = (last: Sighting, result: LocateResult): Sighting =>
  isLocated(result) ? { center: result.position } : { center: last.center, lost: result.kind };

const sighted =
  (center: Coordinates) =>
  (results: Observable<LocateResult>): Observable<Sighting> =>
    results.pipe(scan(sightingAfter, { center }));
const isFollowed = (status: LocateMeStatus): status is Followed => status.kind === 'located' || status.kind === 'following';

const locating = (): LocateMeStatus => ({ kind: 'locating' });

const located =
  (ports: LocateMePorts, follow: Follow) =>
  (zoom: number): Observable<LocateMeStatus> =>
    ports.locate().pipe(
      connect((results) =>
        results.pipe(
          take(1),
          switchMap((first) =>
            isLocated(first)
              ? follow(
                  {
                    kind: 'located',
                    move: 'flight',
                    turn: KEPT,
                    view: { center: first.position, zoom: Math.max(STREET_LEVEL, zoom) }
                  },
                  sighted(first.position)(results)
                )
              : of(first)
          )
        )
      ),
      startWith(locating())
    );

const opened =
  (ports: LocateMePorts, follow: Follow) =>
  (view: OpeningView): Observable<LocateMeStatus> =>
    follow({ kind: 'following', move: 'jump', turn: KEPT, view }, sighted(view.center)(ports.locate()));

const quietened = (status: LocateMeStatus): LocateMeStatus => (status.kind === 'locating' ? status : QUIET);

const statusAfter = (status: LocateMeStatus, event: LocateMeStatus | Moved): LocateMeStatus =>
  event.kind === 'moved' ? quietened(status) : event;

const isChange = ([before, after]: readonly [LocateMeStatus, LocateMeStatus]): boolean => before !== after;

const locateMe =
  (ports: LocateMePorts) =>
  ({ requests, norths, interruptions, openings }: LocateMeInputs): Observable<LocateMeStatus> => {
    const presses = requests.pipe(share());
    const follow = followVisitor(ports.heading, { presses, norths, interruptions });
    return merge(
      merge(
        presses.pipe(map((zoom) => (): Observable<LocateMeStatus> => located(ports, follow)(zoom))),
        openings.pipe(map((view) => (): Observable<LocateMeStatus> => opened(ports, follow)(view)))
      ).pipe(exhaustMap((session) => session())),
      interruptions.pipe(map((): Moved => MOVED))
    ).pipe(
      scan(statusAfter, QUIET),
      startWith(QUIET),
      pairwise(),
      filter(isChange),
      map(([, after]) => after),
      share()
    );
  };

export { isFollowed, type Locate, type Located, type LocateMeStatus, type LocateResult, locateMe, type OpeningView };
