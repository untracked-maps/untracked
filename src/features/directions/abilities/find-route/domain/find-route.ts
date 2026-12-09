import {
  combineLatest,
  defer,
  ignoreElements,
  map,
  merge,
  type Observable,
  of,
  scan,
  shareReplay,
  startWith,
  switchMap,
  take
} from 'rxjs';
import type { Bike } from '../../../domain/bike';
import type { Mode } from '../../../domain/mode';
import type { Plan } from './itinerary';
import { type Chosen, chosenIn, type Found, type Routed } from './route-choice';
import { routesBetween } from './routes-between';
import type { Coordinates, Endpoint, Field, Trip } from './trip';
import { timed } from './trip';
import { edited, type TripEdits } from './trip-edits';
import { endsOf, type Located, type NotLocated, needsPosition, type Position, positionOf, type TripEnds } from './trip-ends';

type Locate = () => Observable<Located | NotLocated>;

type FindRoutePorts = {
  readonly locate: Locate;
  readonly plan: Plan;
  readonly keptMode: () => Observable<Mode | undefined>;
  readonly keptBike: () => Observable<Bike | undefined>;
  readonly now: () => Date;
};

type TripAsked = {
  readonly trip: Trip;
  readonly mode: Mode | undefined;
};

type FindRouteInputs = TripEdits & {
  readonly trips: Observable<TripAsked | undefined>;
  readonly modes: Observable<Mode>;
  readonly bikes: Observable<Bike>;
  readonly names: Observable<NamedPoint>;
  readonly ranks: Observable<number>;
};

type NamedPoint = {
  readonly name: string;
  readonly at: Coordinates;
};

type Shown =
  | { readonly kind: 'locating'; readonly trip: Trip }
  | { readonly kind: 'start-needed'; readonly trip: Trip; readonly field: Field }
  | { readonly kind: 'routed'; readonly trip: Trip; readonly routes: Found };

type Directions =
  | { readonly kind: 'closed' }
  | (Exclude<Shown, { readonly kind: 'routed' }> & { readonly mode: Mode })
  | (Routed & { readonly bike: Bike });

const CLOSED: Directions = { kind: 'closed' };

const FIRST_MODE: Mode = 'walk';

const FIRST_BIKE: Bike = 'regular';

const samePoint = (one: Coordinates, other: Coordinates): boolean =>
  one.longitude === other.longitude && one.latitude === other.latitude;

const renamed = (end: Endpoint, named: readonly NamedPoint[]): Endpoint => {
  const name = end.kind === 'point' ? named.find(({ at }) => samePoint(end.at, at))?.name : undefined;
  return end.kind === 'point' && name !== undefined ? { ...end, name } : end;
};

const withNames = (shown: Shown, named: readonly NamedPoint[]): Shown => ({
  ...shown,
  trip: {
    ...shown.trip,
    from: renamed(shown.trip.from, named),
    ...(shown.trip.via === undefined ? {} : { via: renamed(shown.trip.via, named) }),
    to: renamed(shown.trip.to, named)
  }
});

const directionsOf =
  (ports: FindRoutePorts, bike$: Observable<Bike>) =>
  ({ trip, ends }: TripEnds): Observable<Shown> => {
    if (ends === 'locating') {
      return of({ kind: 'locating', trip });
    }
    if (typeof ends === 'string') {
      return of({ kind: 'start-needed', trip, field: ends });
    }
    return routesBetween(ports, bike$)(ends, trip.when).pipe(map((routes) => ({ kind: 'routed', trip, routes })));
  };

type ChosenBike = Chosen & { readonly bike: Bike };

const directionsWith = (shown: Shown, chosen: ChosenBike): Directions =>
  shown.kind === 'routed'
    ? { ...chosenIn(shown.trip, shown.routes, chosen), bike: chosen.bike }
    : { ...shown, mode: chosen.mode };

const choicesOf = (
  mode$: Observable<Mode>,
  bike$: Observable<Bike>,
  trip$: Observable<Trip>,
  ranks: Observable<number>
): Observable<ChosenBike> =>
  combineLatest([mode$, bike$, trip$]).pipe(
    switchMap(([mode, bike]) =>
      ranks.pipe(
        startWith(0),
        map((rank): ChosenBike => ({ mode, rank, bike }))
      )
    )
  );

type Kept = { readonly mode$: Observable<Mode>; readonly bike$: Observable<Bike> };

const openedWith =
  (ports: FindRoutePorts, inputs: FindRouteInputs, kept: Kept) =>
  ({ trip: opened, mode }: TripAsked): Observable<Directions> => {
    const { modes, names, ranks } = inputs;
    const mode$ = mode === undefined ? kept.mode$ : merge(of(mode), modes);
    const position$ = defer(ports.locate).pipe(take(1), map(positionOf), startWith<Position>('locating'), shareReplay(1));
    const trip$ = edited(timed(opened, opened.when, ports.now()), inputs, ports.now).pipe(shareReplay(1));
    const shown$ = trip$.pipe(
      switchMap((trip) =>
        needsPosition(trip) ? position$.pipe(map((position) => endsOf(trip, position))) : of(endsOf(trip, 'lost'))
      ),
      switchMap(directionsOf(ports, kept.bike$))
    );
    return combineLatest([
      shown$,
      choicesOf(mode$, kept.bike$, trip$, ranks),
      names.pipe(
        scan((all: readonly NamedPoint[], named: NamedPoint): readonly NamedPoint[] => [named, ...all], []),
        startWith([])
      )
    ]).pipe(map(([shown, chosen, named]): Directions => directionsWith(withNames(shown, named), chosen)));
  };

const keptOr = <T>(kept: () => Observable<T | undefined>, first: T, chosen: Observable<T>): Observable<T> =>
  merge(
    kept().pipe(
      take(1),
      map((value) => value ?? first)
    ),
    chosen
  ).pipe(shareReplay(1));

const findRoute =
  (ports: FindRoutePorts) =>
  (inputs: FindRouteInputs): Observable<Directions> => {
    const kept: Kept = {
      mode$: keptOr(ports.keptMode, FIRST_MODE, inputs.modes),
      bike$: keptOr(ports.keptBike, FIRST_BIKE, inputs.bikes)
    };
    return merge(
      kept.mode$.pipe(ignoreElements()),
      kept.bike$.pipe(ignoreElements()),
      inputs.trips.pipe(switchMap((asked) => (asked === undefined ? of(CLOSED) : openedWith(ports, inputs, kept)(asked))))
    );
  };

export { type Directions, findRoute, type NamedPoint, type TripAsked };
