import type { Observable } from 'rxjs';
import type { CategoryKey } from '../../../domain/categories';
import type { Coordinates, Place } from '../../../domain/place';
import { servesDish } from './dishes';

type AreaBounds = {
  readonly west: number;
  readonly south: number;
  readonly east: number;
  readonly north: number;
};

type MapArea = {
  readonly center: Coordinates;
  readonly bounds: AreaBounds;
};

type PlacesQuery = {
  readonly bbox: AreaBounds;
  readonly category: CategoryKey;
  readonly limit: number;
  readonly keeps?: (place: Place) => boolean;
};

type LoadPlacesIn = (query: PlacesQuery) => Observable<readonly Place[]>;

const queryOf = (
  bbox: AreaBounds,
  { category, dish }: { readonly category: CategoryKey; readonly dish?: string | undefined },
  limit: number
): PlacesQuery => ({ bbox, category, limit, ...(dish === undefined ? {} : { keeps: servesDish(dish) }) });

const CENTRE_OF_PARIS: Coordinates = { longitude: 2.3522, latitude: 48.8566 };

const UNSEEN: MapArea = {
  center: CENTRE_OF_PARIS,
  bounds: {
    west: CENTRE_OF_PARIS.longitude,
    south: CENTRE_OF_PARIS.latitude,
    east: CENTRE_OF_PARIS.longitude,
    north: CENTRE_OF_PARIS.latitude
  }
};

export { type AreaBounds, type LoadPlacesIn, type MapArea, queryOf, UNSEEN };
