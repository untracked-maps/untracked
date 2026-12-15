import type { Itinerary, Leg } from '../../domain/itinerary';
import { manoeuvresOf } from '../../domain/manoeuvres';
import type { Coordinates, Trip } from '../../domain/trip';

type Legs = Itinerary['legs'];

type Path = Leg['path'];

type Spot = { readonly leg: number; readonly point: number; readonly apart: number };

const apart = (one: Coordinates, other: Coordinates): number =>
  Math.hypot(one.longitude - other.longitude, one.latitude - other.latitude);

const spotsOf = (legs: Legs, from: Coordinates): readonly Spot[] =>
  legs.flatMap(({ path }, leg) => path.map((point, index) => ({ leg, point: index, apart: apart(point, from) })));

const nearestOf = (legs: Legs, from: Coordinates): Spot =>
  spotsOf(legs, from).reduce((best, spot) => (spot.apart <= best.apart ? spot : best), {
    leg: 0,
    point: 0,
    apart: apart(legs[0].path[0], from)
  });

const legsFrom = (legs: Legs, count: number): Legs => {
  const [, second, ...others] = legs;
  return count === 0 || second === undefined ? legs : legsFrom([second, ...others], count - 1);
};

const pathFrom = (path: Path, count: number): Path => {
  const [, second, third, ...others] = path;
  return count === 0 || third === undefined ? path : pathFrom([second, third, ...others], count - 1);
};

const aheadOf = (route: Itinerary, from: Coordinates): Itinerary => {
  const nearest = nearestOf(route.legs, from);
  const [leg, ...others] = legsFrom(route.legs, nearest.leg);
  const [, next, ...rest] = pathFrom(leg.path, nearest.point);
  return { ...route, legs: [{ ...leg, path: [from, next, ...rest] }, ...others] };
};

const routeAheadOf = (route: Itinerary, trip: Trip, current: number): Itinerary =>
  aheadOf(route, manoeuvresOf(route, trip).reduce((found, manoeuvre, index) => (index === current ? manoeuvre : found)).from);

export { routeAheadOf };
