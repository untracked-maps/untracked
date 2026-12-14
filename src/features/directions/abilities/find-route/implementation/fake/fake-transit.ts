import type { Itineraries, Itinerary, Leg, PlanQuery } from '../../domain/itinerary';
import { LINE_KINDS } from '../../domain/line-kinds';
import type { Coordinates } from '../../domain/trip';
import { accessesOf } from './fake-accesses';
import { alertsOn } from './fake-alerts';
import { fareOf } from './fake-fares';
import { lengthAlong } from './fake-geometry';
import { BUSES, type FakeLine, lineOf, picked, RAILS, SUBWAYS, TRAMS } from './fake-lines';
import { seedOf } from './fake-seed';
import { metresPerMinute } from './fake-speeds';
import { STAIRS, stairsAt } from './fake-stairs';
import { type Calls, callsAt, stopsCountOf } from './fake-stops';

type Path = readonly [Coordinates, Coordinates, ...Coordinates[]];

type Segment = { readonly line: FakeLine; readonly path: Path };

type Pattern = readonly [Segment, ...Segment[]];

type Ranked = { readonly pattern: Pattern; readonly rank: number };

type Ridden = { readonly segment: Segment; readonly leaves: number; readonly arrives: number };

type Trip = { readonly from: Coordinates; readonly to: Coordinates; readonly seed: number; readonly query: PlanQuery };

const MINUTE = 60_000;
const MILLISECONDS_PER_SECOND = 1000;
const NAMES_APART = 5;
const TRANSFER_MINUTES = 2;
const LATER_DEPARTURES = [1, 2] as const;

const minutesAlong = (path: Path, perMinute: number): number => Math.round(lengthAlong(path) / perMinute) * MINUTE;

const rideOf = ({ line, path }: Segment): number => Math.max(MINUTE, minutesAlong(path, line.metresPerMinute));

const offsetOf = (line: FakeLine, seed: number): number => (seed % line.every) * MINUTE;

const vehicleAt =
  (round: (value: number) => number) =>
  (line: FakeLine, seed: number, time: number): number => {
    const offset = offsetOf(line, seed);
    const every = line.every * MINUTE;
    return round((time - offset) / every) * every + offset;
  };

const nextAfter = vehicleAt(Math.ceil);

const previousBefore = vehicleAt(Math.floor);

const ridesAfter = (previous: Ridden, [next, ...rest]: readonly Segment[], seed: number): readonly Ridden[] => {
  if (next === undefined) {
    return [];
  }
  const vehicle = nextAfter(next.line, seed, previous.arrives + TRANSFER_MINUTES * MINUTE);
  const ridden: Ridden = { segment: next, leaves: vehicle, arrives: vehicle + rideOf(next) };
  return [ridden, ...ridesAfter(ridden, rest, seed)];
};

const ridesFrom = ([first, ...others]: Pattern, seed: number, leaves: number): readonly [Ridden, ...Ridden[]] => {
  const start: Ridden = { segment: first, leaves, arrives: leaves + rideOf(first) };
  return [start, ...ridesAfter(start, others, seed)];
};

const walkOf = (path: Path, query: PlanQuery): number => minutesAlong(path, metresPerMinute('walk', query));

const lastOf = <T>(items: readonly [T, ...T[]]): T => items.reduce((_, item) => item);

const ends = ({ from, to }: Trip, pattern: Pattern): { readonly into: Path; readonly out: Path } => ({
  into: [from, pattern[0].path[0]],
  out: [lastOf(lastOf(pattern).path), to]
});

const SECONDS_PER_MINUTE = 60;

const walkLeg = (path: Path, query: PlanQuery): Leg => ({
  mode: 'walk',
  path,
  duration: walkOf(path, query) / MILLISECONDS_PER_SECOND,
  distance: Math.round(lengthAlong(path))
});

const rideLeg = (trip: Trip, { segment: { line, path }, leaves, arrives }: Ridden, calls: Calls): Leg => ({
  mode: 'transit',
  path,
  ride: {
    line: lineOf(line),
    from: calls.from,
    to: calls.to,
    headsign: picked(line.headsigns, trip.seed),
    departure: new Date(leaves),
    arrival: new Date(arrives),
    stops: calls.stops,
    ...accessesOf(line.kind, trip.seed + calls.stops.length),
    ...alertsOn({ line, calls, leaves })
  }
});

const transferAt = ([start]: Path): Leg => ({
  mode: 'walk',
  path: [start, start],
  duration: TRANSFER_MINUTES * SECONDS_PER_MINUTE
});

type Riding = { readonly next: number; readonly legs: readonly Leg[] };

const rideLegs = (trip: Trip, rides: readonly Ridden[], first: number): readonly Leg[] =>
  rides.reduce(
    ({ next, legs }: Riding, ridden): Riding => {
      const count = stopsCountOf(ridden.segment.line, ridden.leaves, ridden.arrives);
      const leg = rideLeg(trip, ridden, callsAt(next, count, ridden.leaves, ridden.arrives));
      return { next: next + count + 1, legs: legs.length === 0 ? [leg] : [...legs, transferAt(ridden.segment.path), leg] };
    },
    { next: first, legs: [] }
  ).legs;

const itineraryOf = (trip: Trip, pattern: Pattern, leaves: number, first: number): Itinerary => {
  const { into, out } = ends(trip, pattern);
  const rides = ridesFrom(pattern, trip.seed, leaves);
  const legs: readonly [Leg, ...Leg[]] = [walkLeg(into, trip.query), ...rideLegs(trip, rides, first), walkLeg(out, trip.query)];
  return {
    departure: new Date(leaves - walkOf(into, trip.query)),
    arrival: new Date(lastOf(rides).arrives + walkOf(out, trip.query)),
    distance: Math.round(legs.reduce((metres, leg) => metres + lengthAlong(leg.path), 0)),
    legs,
    fare: fareOf(rides.map(({ segment }) => segment.line.kind))
  };
};

const firstVehicle = (trip: Trip, pattern: Pattern): number => {
  const { into, out } = ends(trip, pattern);
  const { at, arriveBy } = trip.query;
  if (!arriveBy) {
    return nextAfter(pattern[0].line, trip.seed, at.getTime() + walkOf(into, trip.query));
  }
  return pattern
    .toReversed()
    .reduce(
      (deadline, segment, index) =>
        previousBefore(segment.line, trip.seed, deadline - rideOf(segment) - (index === 0 ? 0 : TRANSFER_MINUTES * MINUTE)),
      at.getTime() - walkOf(out, trip.query)
    );
};

const departuresOf =
  (trip: Trip) =>
  (pattern: Pattern, rank: number): readonly [Itinerary, ...Itinerary[]] => {
    const first = firstVehicle(trip, pattern);
    const names = trip.seed + rank * NAMES_APART;
    const every = pattern[0].line.every * MINUTE;
    const step = trip.query.arriveBy ? -every : every;
    return [
      itineraryOf(trip, pattern, first, names),
      ...LATER_DEPARTURES.map((later) => itineraryOf(trip, pattern, first + later * step, names))
    ];
  };

const patternsOf = ({ from, to }: Trip, seed: number): readonly [Pattern, ...Pattern[]] => {
  const at = stairsAt(from, to);
  const middle = STAIRS - 1;
  const [start, turn, halfway] = [at(1, 0), at(1, 1), at(middle, 1)];
  const [climb, end] = [at(middle, middle), at(STAIRS, middle)];
  const whole: Path = [start, turn, halfway, climb, end];
  const along = (line: FakeLine): Pattern => [{ line, path: whole }];
  return [
    along(picked(SUBWAYS, seed)),
    [
      { line: picked(SUBWAYS, seed), path: [start, turn, halfway] },
      { line: picked(RAILS, seed), path: [halfway, climb, end] }
    ],
    along(picked(BUSES, seed)),
    along(picked(TRAMS, seed)),
    along(picked(RAILS, seed))
  ];
};

const someOf = (kept: readonly Ranked[], all: readonly [Ranked, ...Ranked[]]): readonly [Ranked, ...Ranked[]] => {
  const [first, ...others] = kept;
  return first === undefined ? all : [first, ...others];
};

const transitBetween = (from: Coordinates, to: Coordinates, query: PlanQuery): Itineraries => {
  const trip: Trip = { from, to, seed: seedOf(from) + seedOf(to), query };
  const allowed = query.transitModes ?? LINE_KINDS;
  const [one, ...more] = patternsOf(trip, trip.seed);
  const all: readonly [Ranked, ...Ranked[]] = [
    { pattern: one, rank: 0 },
    ...more.map((pattern, index) => ({ pattern, rank: index + 1 }))
  ];
  const [first, ...others] = someOf(
    all.filter(({ pattern }) => pattern.every(({ line }) => allowed.includes(line.kind))),
    all
  );
  const timed = ({ pattern, rank }: Ranked): readonly Itinerary[] => departuresOf(trip)(pattern, rank);
  return [...departuresOf(trip)(first.pattern, first.rank), ...others.flatMap(timed)];
};

export { transitBetween };
