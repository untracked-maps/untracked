import { combineLatest, defer, map, merge, type Observable, of, scan, shareReplay, startWith, switchMap, take } from 'rxjs';
import { MODES, type Mode } from '../../../domain/mode';
import type { Itinerary, Plan } from './itinerary';
import { type ChosenEnd, type Coordinates, type Endpoint, type Field, swapped, type Trip, withEnd } from './trip';

type Located = { readonly kind: 'located'; readonly position: Coordinates };

type NotLocated = { readonly kind: 'permission-denied' | 'position-unavailable' | 'timeout' };

type Locate = () => Observable<Located | NotLocated>;

type FindRoutePorts = {
  readonly locate: Locate;
  readonly plan: Plan;
  readonly keptMode: () => Observable<Mode | undefined>;
  readonly now: () => Date;
};

type FindRouteInputs = {
  readonly trips: Observable<Trip | undefined>;
  readonly ends: Observable<ChosenEnd>;
  readonly swaps: Observable<unknown>;
  readonly modes: Observable<Mode>;
};

type Routes = Partial<Record<Mode, Itinerary>>;

type Shown =
  | { readonly kind: 'locating'; readonly trip: Trip }
  | { readonly kind: 'start-needed'; readonly trip: Trip; readonly field: Field }
  | { readonly kind: 'routed'; readonly trip: Trip; readonly routes: Routes };

type Directions = { readonly kind: 'closed' } | (Shown & { readonly mode: Mode });

type Position = Coordinates | 'locating' | 'lost';

type Ends = { readonly from: Coordinates; readonly to: Coordinates };

type Leg = { readonly trip: Trip; readonly ends: Ends | Field | 'locating' };

const CLOSED: Directions = { kind: 'closed' };

const FIRST_MODE: Mode = 'walk';

const positionOf = (answer: Located | NotLocated): Position => (answer.kind === 'located' ? answer.position : 'lost');

const coordinatesOf = (end: Endpoint, position: Position): Coordinates | Position => (end.kind === 'point' ? end.at : position);

const isCoordinates = (value: Coordinates | Position): value is Coordinates => typeof value !== 'string';

const endsOf = (trip: Trip, position: Position): Leg => {
  const from = coordinatesOf(trip.from, position);
  const to = coordinatesOf(trip.to, position);
  if (isCoordinates(from) && isCoordinates(to)) {
    return { trip, ends: { from, to } };
  }
  if (from === 'lost' || to === 'lost') {
    return { trip, ends: from === 'lost' ? 'from' : 'to' };
  }
  return { trip, ends: 'locating' };
};

const needsPosition = ({ from, to }: Trip): boolean => from.kind === 'position' || to.kind === 'position';

const edited = (opened: Trip, ends: Observable<ChosenEnd>, swaps: Observable<unknown>): Observable<Trip> =>
  merge(
    ends.pipe(
      map(
        (end) =>
          (trip: Trip): Trip =>
            withEnd(trip, end)
      )
    ),
    swaps.pipe(map(() => swapped))
  ).pipe(
    scan((trip, edit) => edit(trip), opened),
    startWith(opened)
  );

const routesBetween =
  ({ plan, now }: FindRoutePorts) =>
  ({ from, to }: Ends): Observable<Routes> => {
    const departure = now();
    return merge(
      ...MODES.map((mode) =>
        plan(from, to, mode, departure).pipe(
          take(1),
          map((itinerary): Routes => ({ [mode]: itinerary }))
        )
      )
    ).pipe(
      scan((routes: Routes, found: Routes): Routes => ({ ...routes, ...found }), {}),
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
    return routesBetween(ports)(ends).pipe(map((routes) => ({ kind: 'routed', trip, routes })));
  };

const openedWith =
  (ports: FindRoutePorts, { ends, swaps }: FindRouteInputs, mode$: Observable<Mode>) =>
  (opened: Trip): Observable<Directions> => {
    const position$ = defer(ports.locate).pipe(take(1), map(positionOf), startWith<Position>('locating'), shareReplay(1));
    const shown$ = edited(opened, ends, swaps).pipe(
      switchMap((trip) =>
        needsPosition(trip) ? position$.pipe(map((position) => endsOf(trip, position))) : of(endsOf(trip, 'lost'))
      ),
      switchMap(directionsOf(ports))
    );
    return combineLatest([shown$, mode$]).pipe(map(([shown, mode]): Directions => ({ ...shown, mode })));
  };

const findRoute =
  (ports: FindRoutePorts) =>
  (inputs: FindRouteInputs): Observable<Directions> => {
    const mode$ = merge(
      ports.keptMode().pipe(
        take(1),
        map((kept) => kept ?? FIRST_MODE)
      ),
      inputs.modes
    ).pipe(shareReplay(1));
    return inputs.trips.pipe(switchMap((trip) => (trip === undefined ? of(CLOSED) : openedWith(ports, inputs, mode$)(trip))));
  };

export { type Directions, findRoute };
