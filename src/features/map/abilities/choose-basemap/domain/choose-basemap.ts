import { distinctUntilChanged, map, type Observable, of, shareReplay, switchMap } from 'rxjs';

type Basemap = 'plan' | 'transit' | 'satellite' | 'bike';

type ChosenBasemap = () => Observable<Basemap>;

type LoadSatelliteImagery<Imagery> = () => Observable<Imagery>;

type ChooseBasemapPorts<Imagery> = {
  readonly chosenBasemap: ChosenBasemap;
  readonly loadSatelliteImagery: LoadSatelliteImagery<Imagery>;
};

type ChooseBasemapInputs = {
  readonly bikeRoute: Observable<boolean>;
};

type DrawnOnBasemap<Imagery> = {
  readonly shown: Observable<Basemap>;
  readonly satelliteImagery: Observable<Imagery | undefined>;
  readonly transitLinesShown: Observable<boolean>;
  readonly bikeLanesShown: Observable<boolean>;
};

const BASEMAPS: readonly [Basemap, ...Basemap[]] = ['plan', 'transit', 'satellite', 'bike'];

const bikeUntilChosen = (basemap: Basemap, index: number): Basemap => (index === 0 ? 'bike' : basemap);

const chooseBasemap =
  <Imagery>({ chosenBasemap, loadSatelliteImagery }: ChooseBasemapPorts<Imagery>) =>
  ({ bikeRoute }: ChooseBasemapInputs): DrawnOnBasemap<Imagery> => {
    const shown = bikeRoute.pipe(
      distinctUntilChanged(),
      switchMap((followed: boolean) => (followed ? chosenBasemap().pipe(map(bikeUntilChosen)) : chosenBasemap())),
      distinctUntilChanged(),
      shareReplay(1)
    );
    const shownIs = (wanted: Basemap): Observable<boolean> =>
      shown.pipe(
        map((basemap) => basemap === wanted),
        distinctUntilChanged()
      );
    return {
      shown,
      satelliteImagery: shownIs('satellite').pipe(
        switchMap((isShown: boolean) => (isShown ? loadSatelliteImagery() : of(undefined)))
      ),
      transitLinesShown: shownIs('transit'),
      bikeLanesShown: shownIs('bike')
    };
  };

export { BASEMAPS, type Basemap, chooseBasemap, type LoadSatelliteImagery };
