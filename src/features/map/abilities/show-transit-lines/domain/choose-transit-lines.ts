import { EMPTY, filter, map, type Observable, switchMap, take, withLatestFrom } from 'rxjs';
import type { TransitLine } from './show-transit-lines';

type Coordinates = {
  readonly longitude: number;
  readonly latitude: number;
};

type Bounds = {
  readonly west: number;
  readonly south: number;
  readonly east: number;
  readonly north: number;
};

type View = {
  readonly center: Coordinates;
  readonly zoom: number;
  readonly bounds: Bounds;
};

type ChooseTransitLinesPorts = {
  readonly linesOnMap: () => Observable<readonly TransitLine[] | undefined>;
};

type ChooseTransitLinesInputs = {
  readonly chosen: Observable<boolean>;
  readonly view: Observable<View>;
};

type TransitLinesChosen = {
  readonly overviews: Observable<{ readonly at: Coordinates; readonly zoom: number }>;
  readonly noLinesHere: Observable<Coordinates>;
};

const CLOSEST_ZOOM = 14.5;

const OVERVIEW_ZOOM = 13.5;

const isTooClose = ({ zoom }: View): boolean => zoom > CLOSEST_ZOOM;

const boundsOnceChosen = (view: View): Bounds => {
  const { center, zoom, bounds } = view;
  const growth = isTooClose(view) ? 2 ** (zoom - OVERVIEW_ZOOM) : 1;
  return {
    west: center.longitude + (bounds.west - center.longitude) * growth,
    south: center.latitude + (bounds.south - center.latitude) * growth,
    east: center.longitude + (bounds.east - center.longitude) * growth,
    north: center.latitude + (bounds.north - center.latitude) * growth
  };
};

const crosses =
  ({ west, south, east, north }: Bounds) =>
  ({ path }: TransitLine): boolean =>
    path.some((_, index) => {
      const ends = path.slice(index, index + 2);
      const longitudes = ends.map(([longitude]) => longitude);
      const latitudes = ends.map(([, latitude]) => latitude);
      return (
        Math.max(...longitudes) >= west &&
        Math.min(...longitudes) <= east &&
        Math.max(...latitudes) >= south &&
        Math.min(...latitudes) <= north
      );
    });

const chooseTransitLines =
  ({ linesOnMap }: ChooseTransitLinesPorts) =>
  ({ chosen, view }: ChooseTransitLinesInputs): TransitLinesChosen => ({
    overviews: chosen.pipe(
      filter(Boolean),
      withLatestFrom(view),
      filter(([, seen]) => isTooClose(seen)),
      map(([, { center }]) => ({ at: center, zoom: OVERVIEW_ZOOM }))
    ),
    noLinesHere: chosen.pipe(
      switchMap((isChosen: boolean) =>
        isChosen
          ? linesOnMap().pipe(
              filter((lines) => lines !== undefined),
              take(1)
            )
          : EMPTY
      ),
      withLatestFrom(view),
      filter(([lines, seen]) => !lines.some(crosses(boundsOnceChosen(seen)))),
      map(([, { center }]) => center)
    )
  });

export { chooseTransitLines };
