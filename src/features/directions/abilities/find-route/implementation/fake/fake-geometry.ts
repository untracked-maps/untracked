import type { Coordinates } from '../../domain/trip';

const EARTH_MEAN_RADIUS_IN_METRES = 6_371_008.8;
const DEGREES_PER_HALF_TURN = 180;
const RADIANS_PER_DEGREE = Math.PI / DEGREES_PER_HALF_TURN;
const METRES_PER_DEGREE = EARTH_MEAN_RADIUS_IN_METRES * RADIANS_PER_DEGREE;

type Shift = {
  readonly east: number;
  readonly north: number;
};

const shiftBetween = (one: Coordinates, other: Coordinates): Shift => ({
  east:
    (other.longitude - one.longitude) *
    Math.cos(((one.latitude + other.latitude) / 2) * RADIANS_PER_DEGREE) *
    METRES_PER_DEGREE,
  north: (other.latitude - one.latitude) * METRES_PER_DEGREE
});

const lengthOfShift = ({ east, north }: Shift): number => Math.hypot(east, north);

const metresBetween = (one: Coordinates, other: Coordinates): number => lengthOfShift(shiftBetween(one, other));

const lengthAlong = ([first, ...others]: readonly [Coordinates, ...Coordinates[]]): number =>
  others.reduce(({ length, previous }, point) => ({ length: length + metresBetween(previous, point), previous: point }), {
    length: 0,
    previous: first
  }).length;

const degreesNorthOf = (metres: number): number => metres / METRES_PER_DEGREE;

const degreesEastOf = (metres: number, latitude: number): number =>
  metres / (METRES_PER_DEGREE * Math.cos(latitude * RADIANS_PER_DEGREE));

export { degreesEastOf, degreesNorthOf, lengthAlong, lengthOfShift, metresBetween, type Shift, shiftBetween };
