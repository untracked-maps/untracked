import type { Itineraries, Itinerary, Leg, PlanQuery } from '../../domain/itinerary';
import { LINE_KINDS } from '../../domain/line-kinds';
import type { Coordinates } from '../../domain/trip';
import { fareOf } from './fake-fares';
import { lengthAlong } from './fake-geometry';
import { BUSES, type FakeLine, lineOf, picked, RAILS, STOPS, SUBWAYS, TRAMS } from './fake-lines';
import { seedOf } from './fake-seed';
import { metresPerMinute } from './fake-speeds';
import { STAIRS, stairsAt } from './fake-stairs';

type Path = readonly [Coordinates, Coordinates, ...Coordinates[]];

type Segment = { readonly line: FakeLine; readonly path: Path; readonly stop: string };

type Pattern = readonly [Segment, ...Segment[]];

type Ridden = { readonly segment: Segment; readonly leaves: number; readonly arrives: number };

type Trip = { readonly from: Coordinates; readonly to: Coordinates; readonly seed: number; readonly query: PlanQuery };

const MINUTE = 60_000;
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

const itineraryOf = (trip: Trip, pattern: Pattern, leaves: number): Itinerary => {
  const { into, out } = ends(trip, pattern);
  const rides = ridesFrom(pattern, trip.seed, leaves);
  const legs: readonly [Leg, ...Leg[]] = [
    { mode: 'walk', path: into },
    ...rides.map(
      ({ segment: { line, path, stop }, leaves: vehicle }): Leg => ({
        mode: 'transit',
        path,
        ride: {
          line: lineOf(line),
          from: stop,
          headsign: picked(line.headsigns, trip.seed),
          departure: new Date(vehicle)
        }
      })
    ),
    { mode: 'walk', path: out }
  ];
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
  (pattern: Pattern): readonly [Itinerary, ...Itinerary[]] => {
    const first = firstVehicle(trip, pattern);
    const every = pattern[0].line.every * MINUTE;
    const step = trip.query.arriveBy ? -every : every;
    return [
      itineraryOf(trip, pattern, first),
      ...LATER_DEPARTURES.map((later) => itineraryOf(trip, pattern, first + later * step))
    ];
  };

const BUS_STOP = 2;

const TRAM_STOP = 3;

const TRAIN_STOP = 4;

const patternsOf = ({ from, to, seed }: Trip): readonly [Pattern, ...Pattern[]] => {
  const at = stairsAt(from, to);
  const middle = STAIRS - 1;
  const [start, turn, halfway] = [at(1, 0), at(1, 1), at(middle, 1)];
  const [climb, end] = [at(middle, middle), at(STAIRS, middle)];
  const whole: Path = [start, turn, halfway, climb, end];
  const along = (line: FakeLine, stop: number): Pattern => [{ line, path: whole, stop: picked(STOPS, seed + stop) }];
  return [
    along(picked(SUBWAYS, seed), 0),
    [
      { line: picked(SUBWAYS, seed), path: [start, turn, halfway], stop: picked(STOPS, seed) },
      { line: picked(RAILS, seed), path: [halfway, climb, end], stop: picked(STOPS, seed + 1) }
    ],
    along(picked(BUSES, seed), BUS_STOP),
    along(picked(TRAMS, seed), TRAM_STOP),
    along(picked(RAILS, seed), TRAIN_STOP)
  ];
};

const someOf = (kept: readonly Pattern[], all: readonly [Pattern, ...Pattern[]]): readonly [Pattern, ...Pattern[]] => {
  const [first, ...others] = kept;
  return first === undefined ? all : [first, ...others];
};

const transitBetween = (from: Coordinates, to: Coordinates, query: PlanQuery): Itineraries => {
  const trip: Trip = { from, to, seed: seedOf(from) + seedOf(to), query };
  const allowed = query.transitModes ?? LINE_KINDS;
  const all = patternsOf(trip);
  const [first, ...others] = someOf(
    all.filter((pattern) => pattern.every(({ line }) => allowed.includes(line.kind))),
    all
  );
  return [...departuresOf(trip)(first), ...others.flatMap(departuresOf(trip))];
};

export { transitBetween };
