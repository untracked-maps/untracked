import { type Observable, of } from 'rxjs';
import type { Mode } from '../../../../domain/mode';
import type { Itineraries, Itinerary, Leg, Plan, PlanQuery, Traffic } from '../../domain/itinerary';
import type { Coordinates } from '../../domain/trip';
import { degreesNorthOf, lengthAlong, metresBetween, shiftBetween } from './fake-geometry';
import { rentalLegs } from './fake-rental';
import { metresPerMinute } from './fake-speeds';
import { stepsAlong } from './fake-steps';
import { slowedBy, trafficBetween } from './fake-traffic';
import { throughStop } from './stop-route';

type Path = readonly [Coordinates, Coordinates, ...Coordinates[]];

const STAIRS = 3;
const TRANSIT_WAIT_MINUTES = 4;
const MILLISECONDS_PER_MINUTE = 60_000;
const SECONDS_PER_MINUTE = 60;
const SHORTEST_WITH_OTHERS = 300;
const DETOUR_SHARE = 0.12;

const stairsAt =
  (from: Coordinates, to: Coordinates) =>
  (east: number, north: number): Coordinates => ({
    longitude: from.longitude + ((to.longitude - from.longitude) * east) / STAIRS,
    latitude: from.latitude + ((to.latitude - from.latitude) * north) / STAIRS
  });

const eastFirst = (from: Coordinates, to: Coordinates): Path => {
  const at = stairsAt(from, to);
  const middle = STAIRS - 1;
  return [from, at(1, 0), at(1, 1), at(middle, 1), at(middle, middle), at(STAIRS, middle), to];
};

const northFirst = (from: Coordinates, to: Coordinates): Path => {
  const at = stairsAt(from, to);
  const middle = STAIRS - 1;
  return [from, at(0, 1), at(1, 1), at(1, middle), at(middle, middle), at(middle, STAIRS), to];
};

const aroundTheBlock = (from: Coordinates, to: Coordinates): Path => {
  const { east, north } = shiftBetween(from, to);
  const detour = degreesNorthOf((Math.abs(east) + Math.abs(north)) * DETOUR_SHARE);
  const away = north < 0 ? detour : -detour;
  return [
    from,
    { longitude: from.longitude, latitude: from.latitude + away },
    { longitude: to.longitude, latitude: from.latitude + away },
    to
  ];
};

const transitBetween = (from: Coordinates, to: Coordinates): readonly [Leg, ...Leg[]] => {
  const at = stairsAt(from, to);
  const middle = STAIRS - 1;
  return [
    { mode: 'walk', path: [from, at(1, 0)] },
    { mode: 'transit', path: [at(1, 0), at(1, 1), at(middle, 1), at(middle, middle), at(STAIRS, middle)] },
    { mode: 'walk', path: [at(STAIRS, middle), to] }
  ];
};

const legAlong =
  (mode: Mode) =>
  (path: Path): readonly [Leg, ...Leg[]] => [{ mode, path, steps: stepsAlong(path) }];

const timedLegs = (legs: readonly [Leg, ...Leg[]], query: PlanQuery): readonly [Leg, ...Leg[]] => {
  const timed = (leg: Leg): Leg => ({
    ...leg,
    duration: Math.round((lengthAlong(leg.path) / metresPerMinute(leg.mode, query)) * SECONDS_PER_MINUTE)
  });
  const [first, ...others] = legs;
  return [timed(first), ...others.map(timed)];
};

const minutesOf = (legs: readonly Leg[], mode: Mode, query: PlanQuery): number =>
  legs.reduce((minutes, leg) => minutes + lengthAlong(leg.path) / metresPerMinute(leg.mode, query), 0) +
  (mode === 'transit' ? TRANSIT_WAIT_MINUTES : 0);

const itineraryOf =
  (mode: Mode, query: PlanQuery, traffic: Traffic | undefined) =>
  (legs: readonly [Leg, ...Leg[]]): Itinerary => {
    const { at, arriveBy } = query;
    const slower = traffic === undefined ? 1 : slowedBy(traffic);
    const duration = Math.round(minutesOf(legs, mode, query) * slower * MILLISECONDS_PER_MINUTE);
    const departure = arriveBy ? at.getTime() - duration : at.getTime();
    return {
      departure: new Date(departure),
      arrival: new Date(departure + duration),
      distance: Math.round(legs.reduce((metres, leg) => metres + lengthAlong(leg.path), 0)),
      legs,
      ...(traffic === undefined ? {} : { traffic })
    };
  };

const pathsBetween = (from: Coordinates, to: Coordinates): readonly [Path, ...Path[]] =>
  Math.round(metresBetween(from, to)) < SHORTEST_WITH_OTHERS
    ? [eastFirst(from, to)]
    : [eastFirst(from, to), northFirst(from, to), aroundTheBlock(from, to)];

const directly =
  (traffic: Traffic | undefined): Plan =>
  (from, to, mode, time): Observable<Itineraries> => {
    const itinerary = itineraryOf(mode, time, traffic);
    if (mode === 'transit') {
      return of([itinerary(transitBetween(from, to))]);
    }
    const rented = mode === 'bike' && time.rental === true ? rentalLegs(from, to) : undefined;
    if (
      rented !== undefined &&
      Math.round(minutesOf(rented, mode, time)) <= Math.round(minutesOf(legAlong('walk')(eastFirst(from, to)), 'walk', time))
    ) {
      return of([itinerary(timedLegs(rented, time))]);
    }
    const along = (path: Path): Itinerary => itinerary(legAlong(mode)(path));
    const [first, ...others] = pathsBetween(from, to);
    return of([along(first), ...others.map(along)]);
  };

const ownBike = ({ rental: _, ...query }: PlanQuery): PlanQuery => query;

const trafficOf = (from: Coordinates, to: Coordinates, mode: Mode, query: PlanQuery): Traffic | undefined => {
  if (mode !== 'car') {
    return undefined;
  }
  const [first, ...others] = query.via === undefined ? [from, to] : [from, query.via, to];
  const { metres } = others.reduce(
    (along, point) => ({ metres: along.metres + lengthAlong(eastFirst(along.last, point)), last: point }),
    { metres: 0, last: first }
  );
  const freeFlowing = (metres / metresPerMinute('car', query)) * MILLISECONDS_PER_MINUTE;
  return trafficBetween(from, to, new Date(query.arriveBy ? query.at.getTime() - freeFlowing : query.at.getTime()));
};

const staircaseEngine: Plan = (from, to, mode, query): Observable<Itineraries> => {
  const plan = directly(trafficOf(from, to, mode, query));
  return query.via === undefined
    ? plan(from, to, mode, query)
    : throughStop(plan)({ from, via: query.via, to }, mode, ownBike(query));
};

export { staircaseEngine };
