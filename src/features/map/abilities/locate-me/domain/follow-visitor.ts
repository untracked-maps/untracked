import { combineLatest, map, type Observable, of, scan, startWith, switchMap, takeUntil } from 'rxjs';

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

type Followed = {
  readonly kind: 'located' | 'following';
  readonly move: 'flight' | 'jump' | 'glide';
  readonly turn: Turn;
  readonly view: FollowedView;
};

type Turned = { readonly turn: Turn; readonly bearing: number | undefined };

type FollowInputs = {
  readonly presses: Observable<unknown>;
  readonly interruptions: Observable<unknown>;
};

type Follow = (first: Followed, positions: Observable<Coordinates>) => Observable<Followed>;

const NORTH = 0;
const KEPT: Turn = 'kept';
const NEXT_TURN: Readonly<Record<Turn, Turn>> = { kept: 'heading', heading: 'north', north: 'heading' };

const nextTurn = (turn: Turn): Turn => NEXT_TURN[turn];

const turnedBy =
  (heading: Heading) =>
  (turn: Turn): Observable<Turned> =>
    turn === 'heading'
      ? heading().pipe(map((bearing) => ({ turn, bearing })))
      : of({ turn, bearing: turn === 'north' ? NORTH : undefined });

const followVisitor =
  (heading: Heading, { presses, interruptions }: FollowInputs): Follow =>
  (first: Followed, positions: Observable<Coordinates>): Observable<Followed> =>
    combineLatest([
      positions.pipe(startWith(first.view.center)),
      presses.pipe(scan(nextTurn, KEPT), startWith(KEPT), switchMap(turnedBy(heading)))
    ]).pipe(
      map(
        ([center, { turn, bearing }], index): Followed =>
          index === 0 ? first : { kind: first.kind, move: 'glide', turn, view: { center, bearing } }
      ),
      takeUntil(interruptions)
    );

export { type Coordinates, type Follow, type Followed, followVisitor, type Heading, KEPT };
