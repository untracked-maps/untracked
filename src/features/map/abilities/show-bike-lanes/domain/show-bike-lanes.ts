import {
  catchError,
  combineLatest,
  concatMap,
  distinctUntilChanged,
  EMPTY,
  exhaustMap,
  filter,
  groupBy,
  map,
  mergeMap,
  type Observable,
  scan,
  shareReplay,
  take
} from 'rxjs';
import { type Bounds, boundsOf, type Square, squaresIn } from './squares';

type BikeLaneKind = 'track' | 'lane' | 'contraflow' | 'shared';

type BikeLane = {
  readonly kind: BikeLaneKind;
  readonly path: readonly (readonly [number, number])[];
};

type LoadBikeLanesIn = (bounds: Bounds) => Observable<readonly BikeLane[]>;

type ShowBikeLanesPorts = {
  readonly shownBikeLanes: () => Observable<boolean>;
  readonly loadBikeLanesIn: LoadBikeLanesIn;
};

type View = {
  readonly zoom: number;
  readonly bounds: Bounds;
};

type ShowBikeLanesInputs<Palette> = {
  readonly palette: Observable<Palette>;
  readonly views: Observable<View>;
};

type BikeLanesShown<Palette> = {
  readonly palette: Observable<Palette | undefined>;
  readonly lanes: Observable<readonly BikeLane[]>;
};

const FARTHEST_ZOOM = 11;

const NO_LANES: readonly BikeLane[] = [];

const loadedOnce =
  (loadBikeLanesIn: LoadBikeLanesIn) =>
  (asked: Observable<Square>): Observable<readonly BikeLane[]> =>
    asked.pipe(
      exhaustMap((square) => loadBikeLanesIn(boundsOf(square)).pipe(catchError(() => EMPTY))),
      take(1)
    );

const showBikeLanes =
  ({ shownBikeLanes, loadBikeLanesIn }: ShowBikeLanesPorts) =>
  <Palette>({ palette, views }: ShowBikeLanesInputs<Palette>): BikeLanesShown<Palette> => ({
    palette: combineLatest([shownBikeLanes(), palette]).pipe(
      map(([shown, shownIn]) => (shown ? shownIn : undefined)),
      distinctUntilChanged()
    ),
    lanes: combineLatest([shownBikeLanes(), views]).pipe(
      filter(([shown, { zoom }]) => shown && zoom >= FARTHEST_ZOOM),
      concatMap(([, { bounds }]) => squaresIn(bounds)),
      groupBy(({ column, row }) => `${column}/${row}`),
      mergeMap(loadedOnce(loadBikeLanesIn)),
      filter(({ length }) => length > 0),
      scan((lanes, found) => [...lanes, ...found], NO_LANES),
      shareReplay(1)
    )
  });

export { type BikeLane, type BikeLaneKind, type BikeLanesShown, type LoadBikeLanesIn, showBikeLanes };
