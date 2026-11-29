import { kilometresBetween } from '../../../domain/distance';
import type { Coordinates, Place } from '../../../domain/place';

const MOST_PLACES = 25;

const nearestTo =
  (center: Coordinates) =>
  (left: Place, right: Place): number =>
    kilometresBetween(center, left.coordinates) - kilometresBetween(center, right.coordinates);

const nearestOfCategory = (places: readonly Place[], center: Coordinates): readonly Place[] =>
  places.toSorted(nearestTo(center)).slice(0, MOST_PLACES);

export { MOST_PLACES, nearestOfCategory, nearestTo };
