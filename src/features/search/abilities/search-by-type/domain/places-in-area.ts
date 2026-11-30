import type { Observable } from 'rxjs';
import type { CategoryKey } from '../../../domain/categories';
import type { Coordinates, Place } from '../../../domain/place';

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
};

type LoadPlacesIn = (query: PlacesQuery) => Observable<readonly Place[]>;

export type { AreaBounds, LoadPlacesIn, MapArea };
