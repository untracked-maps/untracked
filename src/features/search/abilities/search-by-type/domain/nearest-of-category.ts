import { kilometresBetween } from '../../../domain/distance';
import type { Coordinates, Place } from '../../../domain/place';

const MOST_PLACES = 25;

const nearestTo =
  (center: Coordinates) =>
  (left: Place, right: Place): number =>
    kilometresBetween(center, left.coordinates) - kilometresBetween(center, right.coordinates);

export { MOST_PLACES, nearestTo };
