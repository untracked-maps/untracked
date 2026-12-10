import type { Coordinates } from '../../domain/trip';

const STAIRS = 3;

const stairsAt =
  (from: Coordinates, to: Coordinates) =>
  (east: number, north: number): Coordinates => ({
    longitude: from.longitude + ((to.longitude - from.longitude) * east) / STAIRS,
    latitude: from.latitude + ((to.latitude - from.latitude) * north) / STAIRS
  });

export { STAIRS, stairsAt };
