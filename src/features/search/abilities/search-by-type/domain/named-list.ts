import { kilometresBetween } from '../../../domain/distance';
import type { Coordinates, Place } from '../../../domain/place';
import { nearestTo } from './nearest-of-category';
import type { MapArea } from './places-in-area';

type NamedList = {
  readonly name: string;
  readonly places: readonly Place[];
  readonly from?: Coordinates;
};

type NamedOrder = {
  readonly places: readonly Place[];
  readonly fromYou: boolean;
};

const MOST_NAMED = 40;

const MOST_FRAMED = 6;

const NEAR_CENTRE_SHARE = 0.15;

const isNearCentre = ({ center, bounds }: MapArea, position: Coordinates): boolean =>
  kilometresBetween(center, position) <=
  NEAR_CENTRE_SHARE *
    kilometresBetween({ longitude: bounds.west, latitude: bounds.south }, { longitude: bounds.east, latitude: bounds.north });

const namedOrderOf = ({ places, from }: NamedList, area: MapArea, position: Coordinates | undefined): NamedOrder => {
  const fromYou = from === undefined && position !== undefined && isNearCentre(area, position);
  return { places: places.toSorted(nearestTo(fromYou ? position : (from ?? area.center))), fromYou };
};

const framedNamedOf = (
  [first, ...others]: readonly [Place, ...Place[]],
  position: Coordinates | undefined
): readonly [Coordinates, ...Coordinates[]] => [
  first.coordinates,
  ...others.slice(0, MOST_FRAMED - 1).map(({ coordinates }) => coordinates),
  ...(position === undefined ? [] : [position])
];

export { framedNamedOf, MOST_NAMED, type NamedList, namedOrderOf };
