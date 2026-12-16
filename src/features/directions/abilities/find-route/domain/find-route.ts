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
import { type Guidance, guidable, guidanceOf } from './guidance';
import { type Guided, type Guiding, guidingOf, type Missed } from './guiding';
import type { LineKind, Plan } from './itinerary';
import { LINE_KINDS } from './line-kinds';
import { type NamedPoint, namedOf, withNames } from './named-points';
import { type Picking, pickedOf } from './proposal-picks';
import { type Chosen, chosenIn, type Found, type Routed } from './route-choice';
import { routesBetween } from './routes-between';
import type { Field, Trip } from './trip';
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
  readonly details: Observable<number | undefined>;
  readonly departures: Observable<number>;
  readonly steps: Observable<number | undefined>;
  readonly lineKinds: Observable<LineKind>;
  readonly retries: Observable<Mode>;
  readonly guides: Observable<boolean>;
  readonly passes: Observable<number>;
  readonly deviations: Observable<void>;
  readonly reroutes: Observable<void>;
};

type Shown =
  | { readonly kind: 'locating'; readonly trip: Trip }
  | { readonly kind: 'start-needed'; readonly trip: Trip; readonly field: Field }
  | { readonly kind: 'routed'; readonly trip: Trip; readonly routes: Found };

type Directions =
  | { readonly kind: 'closed' }
  | (Exclude<Shown, { readonly kind: 'routed' }> & { readonly mode: Mode })
  | (Routed & { readonly bike: Bike; readonly lineKinds: readonly LineKind[]; readonly guidance?: Guidance });

const CLOSED: Directions = { kind: 'closed' };

const FIRST_MODE: Mode = 'walk';

const FIRST_BIKE: Bike = 'regular';

type Choosing = {
  readonly bike$: Observable<Bike>;
  readonly kinds$: Observable<readonly LineKind[]>;
  readonly retries: Observable<Mode>;
};

const directionsOf =
  (ports: FindRoutePorts, choosing: Choosing) =>
  ({ trip, ends }: TripEnds): Observable<Shown> => {
    if (ends === 'locating') {
      return of({ kind: 'locating', trip });
    }
    if (typeof ends === 'string') {
      return of({ kind: 'start-needed', trip, field: ends });
    }
    return routesBetween(ports, choosing)(ends, trip.when).pipe(map((routes) => ({ kind: 'routed', trip, routes })));
  };

type ChosenBike = Chosen & { readonly bike: Bike; readonly kinds: readonly LineKind[] };

const directionsWith = (shown: Shown, chosen: ChosenBike): Directions =>
  shown.kind === 'routed'
    ? { ...chosenIn(shown.trip, shown.routes, chosen), bike: chosen.bike, lineKinds: chosen.kinds }
    : { ...shown, mode: chosen.mode };

const guidedIn = (directions: Directions): Guided | undefined => {
  if (directions.kind !== 'routed') {
    return undefined;
  }
  const route = directions.routes[directions.mode];
  return route !== undefined && guidable(directions, route) ? { ...directions, route } : undefined;
};

const withGuidance = (directions: Directions, guiding: Guiding | Missed | undefined): Directions =>
  directions.kind === 'routed'
    ? { ...directions, ...guidanceOf({ ...directions, route: directions.routes[directions.mode] }, guiding) }
    : directions;

const guidingFrom = (
  routed$: Observable<Directions>,
  ports: FindRoutePorts,
  inputs: FindRouteInputs
): Observable<Guiding | Missed | undefined> => {
  const guided = (shown: Guided | undefined): Observable<Guiding | Missed | undefined> =>
    shown === undefined ? of(undefined) : guidingOf(ports, inputs)(shown);
  return inputs.guides.pipe(
    switchMap((started: boolean) => (started ? routed$.pipe(take(1), map(guidedIn), switchMap(guided)) : of(undefined))),
    startWith<Guiding | Missed | undefined>(undefined)
  );
};

const choicesOf = (
  mode$: Observable<Mode>,
  { bike$, kinds$ }: Choosing,
  trip$: Observable<Trip>,
  picking: Picking
): Observable<ChosenBike> =>
  combineLatest([mode$, bike$, kinds$, trip$]).pipe(
    switchMap(([mode, bike, kinds]) => pickedOf(picking).pipe(map((picked): ChosenBike => ({ ...picked, mode, bike, kinds }))))
  );

const toggled = (kinds: readonly LineKind[], kind: LineKind): readonly LineKind[] => {
  if (!kinds.includes(kind)) {
    return LINE_KINDS.filter((each) => each === kind || kinds.includes(each));
  }
  return kinds.length === 1 ? kinds : kinds.filter((each) => each !== kind);
};

const choosingOf = (lineKinds: Observable<LineKind>, bike$: Observable<Bike>, retries: Observable<Mode>): Choosing => ({
  bike$,
  retries,
  kinds$: lineKinds.pipe(scan(toggled, LINE_KINDS), startWith(LINE_KINDS), shareReplay(1))
});

type Kept = { readonly mode$: Observable<Mode>; readonly bike$: Observable<Bike> };

const openedWith =
  (ports: FindRoutePorts, inputs: FindRouteInputs, kept: Kept) =>
  ({ trip: opened, mode }: TripAsked): Observable<Directions> => {
    const { modes, names } = inputs;
    const choosing = choosingOf(inputs.lineKinds, kept.bike$, inputs.retries);
    const mode$ = mode === undefined ? kept.mode$ : merge(of(mode), modes);
    const position$ = defer(ports.locate).pipe(take(1), map(positionOf), startWith<Position>('locating'), shareReplay(1));
    const trip$ = edited(timed(opened, opened.when, ports.now()), inputs, ports.now).pipe(shareReplay(1));
    const shown$ = trip$.pipe(
      switchMap((trip) =>
        needsPosition(trip) ? position$.pipe(map((position) => endsOf(trip, position))) : of(endsOf(trip, 'lost'))
      ),
      switchMap(directionsOf(ports, choosing))
    );
    const routed$ = combineLatest([shown$, choicesOf(mode$, choosing, trip$, inputs), namedOf(names)]).pipe(
      map(([shown, chosen, named]): Directions => directionsWith(withNames(shown, named), chosen)),
      shareReplay(1)
    );
    return combineLatest([routed$, guidingFrom(routed$, ports, inputs)]).pipe(
      map(([directions, guiding]) => withGuidance(directions, guiding))
    );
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

export { type Directions, findRoute, type TripAsked };
