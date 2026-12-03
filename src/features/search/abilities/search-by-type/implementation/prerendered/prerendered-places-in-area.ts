import { map, type Observable } from 'rxjs';
import { kindsOf } from '../../../../domain/categories';
import type { Coordinates, LoadPlaces, Place } from '../../../../domain/place';
import { nearestTo } from '../../domain/nearest-of-category';
import type { AreaBounds, LoadPlacesIn } from '../../domain/places-in-area';
import { servesDish } from './served-dishes';

const HALF = 2;

const isIn =
  ({ west, south, east, north }: AreaBounds) =>
  ({ coordinates: { longitude, latitude } }: Place): boolean =>
    longitude >= west && longitude <= east && latitude >= south && latitude <= north;

const centreOf = ({ west, south, east, north }: AreaBounds): Coordinates => ({
  longitude: (west + east) / HALF,
  latitude: (south + north) / HALF
});

const prerenderedPlacesIn =
  (loadPlaces: LoadPlaces): LoadPlacesIn =>
  ({ bbox, category, limit, dish }): Observable<readonly Place[]> =>
    loadPlaces().pipe(
      map((places) =>
        places
          .filter(({ kind }) => kindsOf(category).includes(kind))
          .filter(isIn(bbox))
          .filter((place) => dish === undefined || servesDish(dish)(place))
          .toSorted(nearestTo(centreOf(bbox)))
          .slice(0, limit)
      )
    );

export { prerenderedPlacesIn };
