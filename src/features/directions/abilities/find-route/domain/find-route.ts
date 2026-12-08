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
import { MODES, type Mode } from '../../../domain/mode';
import type { Itineraries, Plan } from './itinerary';
import { type Chosen, chosenIn, type Found, type Routed } from './route-choice';
import type { Coordinates, Endpoint, Field, Trip, TripTime } from './trip';
import { timed } from './trip';
import { edited, planTimeOf, type TripEdits } from './trip-edits';

type Located = { readonly kind: 'located'; readonly position: Coordinates };

type NotLocated = { readonly kind: 'permission-denied' | 'position-unavailable' | 'timeout' };

type Locate = () => Observable<Located | NotLocated>;

type FindRoutePorts = {
  readonly locate: Locate;
  readonly plan: Plan;
  readonly keptMode: () => Observable<Mode | undefined>;
  readonly now: () => Date;
};

type TripAsked = {
  readonly trip: Trip;
  readonly mode: Mode | undefined;
};

type FindRouteInputs = TripEdits & {
  readonly trips: Observable<TripAsked | undefined>;
  readonly modes: Observable<Mode>;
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
  | Routed;

type Position = Coordinates | 'locating' | 'lost';

type Ends = { readonly from: Coordinates; readonly via: Coordinates | undefined; readonly to: Coordinates };

type Leg = { readonly trip: Trip; readonly ends: Ends | Field | 'locating' };

const CLOSED: Directions = { kind: 'closed' };

const FIRST_MODE: Mode = 'walk';

const positionOf = (answer: Located | NotLocated): Position => (answer.kind === 'located' ? answer.position : 'lost');

const coordinatesOf = (end: Endpoint, position: Position): Coordinates | Position => (end.kind === 'point' ? end.at : position);

const isCoordinates = (value: Coordinates | Position): value is Coordinates => typeof value !== 'string';

const FIELDS: readonly Field[] = ['from', 'via', 'to'];

const endsOf = (trip: Trip, position: Position): Leg => {
  const from = coordinatesOf(trip.from, position);
  const via = trip.via === undefined ? undefined : coordinatesOf(trip.via, position);
  const to = coordinatesOf(trip.to, position);
  const lost = FIELDS.find((field) => ({ from, via, to })[field] === 'lost');
  if (lost !== undefined) {
    return { trip, ends: lost };
  }
  return isCoordinates(from) && isCoordinates(to) && (via === undefined || isCoordinates(via))
    ? { trip, ends: { from, via, to } }
    : { trip, ends: 'locating' };
};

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

const needsPosition = ({ from, via, to }: Trip): boolean => [from, via, to].some((end) => end?.kind === 'position');

const routesBetween =
  ({ plan, now }: FindRoutePorts) =>
  ({ from, via, to }: Ends, when: TripTime | undefined): Observable<Found> => {
    const time = planTimeOf(when, now);
    return merge(
      ...MODES.map((mode) =>
        plan(from, to, mode, via === undefined ? time : { ...time, via }).pipe(
          take(1),
          map((itineraries): Itineraries => (via === undefined ? itineraries : [itineraries[0]])),
          map((itineraries): Found => ({ [mode]: itineraries }))
        )
      )
    ).pipe(
      scan((routes: Found, found: Found): Found => ({ ...routes, ...found }), {}),
      startWith({})
    );
  };

const directionsOf =
  (ports: FindRoutePorts) =>
  ({ trip, ends }: Leg): Observable<Shown> => {
    if (ends === 'locating') {
      return of({ kind: 'locating', trip });
    }
    if (typeof ends === 'string') {
      return of({ kind: 'start-needed', trip, field: ends });
    }
    return routesBetween(ports)(ends, trip.when).pipe(map((routes) => ({ kind: 'routed', trip, routes })));
  };

const directionsWith = (shown: Shown, chosen: Chosen): Directions =>
  shown.kind === 'routed' ? chosenIn(shown.trip, shown.routes, chosen) : { ...shown, mode: chosen.mode };

const choicesOf = (mode$: Observable<Mode>, trip$: Observable<Trip>, ranks: Observable<number>): Observable<Chosen> =>
  combineLatest([mode$, trip$]).pipe(
    switchMap(([mode]) =>
      ranks.pipe(
        startWith(0),
        map((rank): Chosen => ({ mode, rank }))
      )
    )
  );

const openedWith =
  (ports: FindRoutePorts, inputs: FindRouteInputs, chosen$: Observable<Mode>) =>
  ({ trip: opened, mode }: TripAsked): Observable<Directions> => {
    const { modes, names, ranks } = inputs;
    const mode$ = mode === undefined ? chosen$ : merge(of(mode), modes);
    const position$ = defer(ports.locate).pipe(take(1), map(positionOf), startWith<Position>('locating'), shareReplay(1));
    const trip$ = edited(timed(opened, opened.when, ports.now()), inputs, ports.now).pipe(shareReplay(1));
    const shown$ = trip$.pipe(
      switchMap((trip) =>
        needsPosition(trip) ? position$.pipe(map((position) => endsOf(trip, position))) : of(endsOf(trip, 'lost'))
      ),
      switchMap(directionsOf(ports))
    );
    return combineLatest([
      shown$,
      choicesOf(mode$, trip$, ranks),
      names.pipe(
        scan((all: readonly NamedPoint[], named: NamedPoint): readonly NamedPoint[] => [named, ...all], []),
        startWith([])
      )
    ]).pipe(map(([shown, chosen, named]): Directions => directionsWith(withNames(shown, named), chosen)));
  };

const findRoute =
  (ports: FindRoutePorts) =>
  (inputs: FindRouteInputs): Observable<Directions> => {
    const chosen$ = merge(
      ports.keptMode().pipe(
        take(1),
        map((kept) => kept ?? FIRST_MODE)
      ),
      inputs.modes
    ).pipe(shareReplay(1));
    return merge(
      chosen$.pipe(ignoreElements()),
      inputs.trips.pipe(switchMap((asked) => (asked === undefined ? of(CLOSED) : openedWith(ports, inputs, chosen$)(asked))))
    );
  };

export { type Directions, findRoute, type NamedPoint, type TripAsked };
