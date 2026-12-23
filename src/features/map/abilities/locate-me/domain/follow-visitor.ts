import {
  combineLatest,
  distinctUntilChanged,
  map,
  merge,
  type Observable,
  of,
  scan,
  startWith,
  switchMap,
  takeUntil
} from 'rxjs';

type Coordinates = {
  readonly longitude: number;
  readonly latitude: number;
};

type FollowedView = {
  readonly center: Coordinates;
  readonly zoom?: number | undefined;
  readonly bearing?: number | undefined;
};

type Heading = () => Observable<number | undefined>;

type Turn = 'kept' | 'heading' | 'north';

type Lost = 'permission-denied' | 'position-unavailable' | 'timeout';

type FollowedTold = Lost | 'heading-unavailable';

type Followed = {
  readonly kind: 'located' | 'following';
  readonly move: 'flight' | 'jump' | 'glide';
  readonly turn: Turn;
  readonly view: FollowedView;
  readonly told?: FollowedTold | undefined;
};

type Sighting = {
  readonly center: Coordinates;
  readonly lost?: Lost | undefined;
};

type Turned = { readonly turn: Turn; readonly bearing: number | undefined };

type FollowInputs = {
  readonly presses: Observable<unknown>;
  readonly norths: Observable<unknown>;
  readonly interruptions: Observable<unknown>;
};

type Follow = (first: Followed, sightings: Observable<Sighting>) => Observable<Followed>;

const NORTH = 0;
const KEPT: Turn = 'kept';
const NEXT_TURN: Readonly<Record<Turn, Turn>> = { kept: 'heading', heading: 'north', north: 'heading' };

const nextTurn = (turn: Turn): Turn => NEXT_TURN[turn];

const northUp = (turn: Turn): Turn => (turn === 'heading' ? 'north' : turn);

const turnsOf = ({ presses, norths }: FollowInputs): Observable<Turn> =>
  merge(presses.pipe(map(() => nextTurn)), norths.pipe(map(() => northUp))).pipe(
    scan((turn: Turn, turned: (before: Turn) => Turn) => turned(turn), KEPT),
    startWith(KEPT),
    distinctUntilChanged()
  );

const turnedBy =
  (heading: Heading) =>
  (turn: Turn): Observable<Turned> =>
    turn === 'heading'
      ? heading().pipe(map((bearing) => ({ turn, bearing })))
      : of({ turn, bearing: turn === 'north' ? NORTH : undefined });

const toldOf = ({ lost }: Sighting, { turn, bearing }: Turned): FollowedTold | undefined =>
  lost ?? (turn === 'heading' && bearing === undefined ? 'heading-unavailable' : undefined);

const followVisitor =
  (heading: Heading, inputs: FollowInputs): Follow =>
  (first: Followed, sightings: Observable<Sighting>): Observable<Followed> =>
    combineLatest([
      sightings.pipe(startWith({ center: first.view.center })),
      turnsOf(inputs).pipe(switchMap(turnedBy(heading)))
    ]).pipe(
      map(
        ([sighting, turned], index): Followed =>
          index === 0
            ? first
            : {
                kind: first.kind,
                move: 'glide',
                turn: turned.turn,
                view: { center: sighting.center, bearing: turned.bearing },
                told: toldOf(sighting, turned)
              }
      ),
      takeUntil(inputs.interruptions)
    );

export { type Coordinates, type Follow, type Followed, followVisitor, type Heading, KEPT, type Lost, type Sighting };
