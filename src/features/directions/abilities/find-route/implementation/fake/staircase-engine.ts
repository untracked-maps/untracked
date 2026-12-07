import { type Observable, of } from 'rxjs';
import type { Mode } from '../../../../domain/mode';
import type { Itinerary, Leg, Plan } from '../../domain/itinerary';
import type { Coordinates } from '../../domain/trip';

type Corners = readonly [Coordinates, Coordinates, Coordinates, Coordinates, Coordinates];

const STAIRS = 3;
const EARTH_MEAN_RADIUS_IN_METRES = 6_371_008.8;
const DEGREES_PER_HALF_TURN = 180;
const RADIANS_PER_DEGREE = Math.PI / DEGREES_PER_HALF_TURN;
const METRES_PER_DEGREE = EARTH_MEAN_RADIUS_IN_METRES * RADIANS_PER_DEGREE;
const METRES_PER_MINUTE: Readonly<Record<Mode, number>> = { walk: 80, bike: 250, transit: 330, car: 300 };
const TRANSIT_WAIT_MINUTES = 4;
const MILLISECONDS_PER_MINUTE = 60_000;

const cornersOf = (from: Coordinates, to: Coordinates): Corners => {
  const at = (east: number, north: number): Coordinates => ({
    longitude: from.longitude + ((to.longitude - from.longitude) * east) / STAIRS,
    latitude: from.latitude + ((to.latitude - from.latitude) * north) / STAIRS
  });
  const middle = STAIRS - 1;
  return [at(1, 0), at(1, 1), at(middle, 1), at(middle, middle), at(STAIRS, middle)];
};

const metresBetween = (one: Coordinates, other: Coordinates): number => {
  const east = (other.longitude - one.longitude) * Math.cos(((one.latitude + other.latitude) / 2) * RADIANS_PER_DEGREE);
  return Math.hypot(east, other.latitude - one.latitude) * METRES_PER_DEGREE;
};

const lengthOf = ({ path: [first, ...others] }: Leg): number =>
  others.reduce(({ length, previous }, point) => ({ length: length + metresBetween(previous, point), previous: point }), {
    length: 0,
    previous: first
  }).length;

const legsOf = (from: Coordinates, to: Coordinates, mode: Mode): readonly [Leg, ...Leg[]] => {
  const [first, second, third, fourth, last] = cornersOf(from, to);
  return mode === 'transit'
    ? [
        { mode: 'walk', path: [from, first] },
        { mode: 'transit', path: [first, second, third, fourth, last] },
        { mode: 'walk', path: [last, to] }
      ]
    : [{ mode, path: [from, first, second, third, fourth, last, to] }];
};

const minutesOf = (legs: readonly Leg[], mode: Mode): number =>
  legs.reduce((minutes, leg) => minutes + lengthOf(leg) / METRES_PER_MINUTE[leg.mode], 0) +
  (mode === 'transit' ? TRANSIT_WAIT_MINUTES : 0);

const staircaseEngine: Plan = (from, to, mode, departure): Observable<Itinerary> => {
  const legs = legsOf(from, to, mode);
  const duration = Math.round(minutesOf(legs, mode) * MILLISECONDS_PER_MINUTE);
  return of({
    departure,
    arrival: new Date(departure.getTime() + duration),
    distance: Math.round(legs.reduce((metres, leg) => metres + lengthOf(leg), 0)),
    legs
  });
};

export { staircaseEngine };
