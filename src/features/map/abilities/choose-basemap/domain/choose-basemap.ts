import { distinctUntilChanged, map, type Observable, of, switchMap } from 'rxjs';

type Basemap = 'plan' | 'transit' | 'satellite' | 'bike';

type ChosenBasemap = () => Observable<Basemap>;

type LoadSatelliteImagery<Imagery> = () => Observable<Imagery>;

type ChooseBasemapPorts<Imagery> = {
  readonly chosenBasemap: ChosenBasemap;
  readonly loadSatelliteImagery: LoadSatelliteImagery<Imagery>;
};

type DrawnOnBasemap<Imagery> = {
  readonly satelliteImagery: Observable<Imagery | undefined>;
  readonly transitLinesShown: Observable<boolean>;
  readonly bikeLanesShown: Observable<boolean>;
};

const BASEMAPS: readonly [Basemap, ...Basemap[]] = ['plan', 'transit', 'satellite', 'bike'];

const chooseBasemap =
  <Imagery>({ chosenBasemap, loadSatelliteImagery }: ChooseBasemapPorts<Imagery>) =>
  (): DrawnOnBasemap<Imagery> => {
    const chosenIs = (wanted: Basemap): Observable<boolean> =>
      chosenBasemap().pipe(
        map((basemap) => basemap === wanted),
        distinctUntilChanged()
      );
    return {
      satelliteImagery: chosenIs('satellite').pipe(
        switchMap((chosen: boolean) => (chosen ? loadSatelliteImagery() : of(undefined)))
      ),
      transitLinesShown: chosenIs('transit'),
      bikeLanesShown: chosenIs('bike')
    };
  };

export { BASEMAPS, type Basemap, chooseBasemap, type LoadSatelliteImagery };
