type Coordinates = {
  readonly longitude: number;
  readonly latitude: number;
};

const EARTH_RADIUS_IN_METRES = 6_371_008.8;

const DEGREES_PER_HALF_TURN = 180;

const radians = (degrees: number): number => (degrees * Math.PI) / DEGREES_PER_HALF_TURN;

const metresBetween = (from: Coordinates, to: Coordinates): number => {
  const half =
    Math.sin(radians(to.latitude - from.latitude) / 2) ** 2 +
    Math.cos(radians(from.latitude)) *
      Math.cos(radians(to.latitude)) *
      Math.sin(radians(to.longitude - from.longitude) / 2) ** 2;
  return 2 * EARTH_RADIUS_IN_METRES * Math.asin(Math.sqrt(half));
};

export { type Coordinates, metresBetween };
