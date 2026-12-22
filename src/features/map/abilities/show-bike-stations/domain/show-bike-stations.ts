import {
  catchError,
  combineLatest,
  distinctUntilChanged,
  filter,
  map,
  type Observable,
  of,
  shareReplay,
  switchMap,
  take,
  timeout,
  timer,
  withLatestFrom
} from 'rxjs';

type BikeStation = {
  readonly id: string;
  readonly name: string;
  readonly at: { readonly longitude: number; readonly latitude: number };
  readonly renting: boolean;
  readonly vehicles: number;
  readonly electric?: number;
  readonly docks?: number;
};

type BikeNetwork = {
  readonly name: string;
  readonly url: string;
  readonly stations: readonly BikeStation[];
};

type Bounds = {
  readonly west: number;
  readonly south: number;
  readonly east: number;
  readonly north: number;
};

type View = { readonly zoom: number; readonly bounds: Bounds };

type LoadBikeNetwork = () => Observable<BikeNetwork>;

type ShowBikeStationsPorts = {
  readonly shownBikeStations: () => Observable<boolean>;
  readonly loadBikeNetwork: LoadBikeNetwork;
  readonly area: Bounds;
};

type ShowBikeStationsInputs = {
  readonly views: Observable<View>;
  readonly appShown: Observable<boolean>;
  readonly touched: Observable<string>;
};

type TouchedStation = {
  readonly station: BikeStation;
  readonly network: Pick<BikeNetwork, 'name' | 'url'>;
};

type BikeStationsShown = {
  readonly stations: Observable<readonly BikeStation[]>;
  readonly outages: Observable<unknown>;
  readonly touched: Observable<TouchedStation>;
};

type Count =
  | { readonly status: 'not looking' }
  | { readonly status: 'down' }
  | { readonly status: 'known'; readonly network: BikeNetwork };

const FARTHEST_ZOOM = 13.5;

const COUNTED_EVERY = 60_000;

const PATIENCE = 10_000;

const meets = (one: Bounds, other: Bounds): boolean =>
  one.west <= other.east && one.east >= other.west && one.south <= other.north && one.north >= other.south;

const counted = (loadBikeNetwork: LoadBikeNetwork): Observable<Count> =>
  loadBikeNetwork().pipe(
    take(1),
    timeout(PATIENCE),
    map((network): Count => ({ status: 'known', network })),
    catchError(() => of<Count>({ status: 'down' }))
  );

const stationsOf = (count: Count): readonly BikeStation[] => (count.status === 'known' ? count.network.stations : []);

const touchedIn = ([id, count]: readonly [string, Count]): readonly TouchedStation[] =>
  count.status === 'known'
    ? count.network.stations.filter((station) => station.id === id).map((station) => ({ station, network: count.network }))
    : [];

const takeableAt = ({ renting, vehicles }: BikeStation): number => (renting ? vehicles : 0);

const showBikeStations =
  ({ shownBikeStations, loadBikeNetwork, area }: ShowBikeStationsPorts) =>
  ({ views, appShown, touched }: ShowBikeStationsInputs): BikeStationsShown => {
    const counts = combineLatest([shownBikeStations(), views, appShown]).pipe(
      map(([shown, { zoom, bounds }, inApp]) => shown && inApp && zoom >= FARTHEST_ZOOM && meets(bounds, area)),
      distinctUntilChanged(),
      switchMap((looking: boolean) =>
        looking ? timer(0, COUNTED_EVERY).pipe(switchMap(() => counted(loadBikeNetwork))) : of<Count>({ status: 'not looking' })
      ),
      shareReplay({ bufferSize: 1, refCount: true })
    );
    return {
      stations: counts.pipe(map(stationsOf)),
      outages: counts.pipe(
        filter(({ status }) => status !== 'not looking'),
        map(({ status }) => status === 'down'),
        distinctUntilChanged(),
        filter(Boolean)
      ),
      touched: touched.pipe(withLatestFrom(counts), switchMap(touchedIn))
    };
  };

export {
  type BikeStation,
  type BikeStationsShown,
  type Bounds,
  type LoadBikeNetwork,
  showBikeStations,
  type TouchedStation,
  takeableAt
};
