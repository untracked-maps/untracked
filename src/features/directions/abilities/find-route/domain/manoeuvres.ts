import type { Itinerary, Leg, Rental, Ride, Step, Turn } from './itinerary';
import type { Coordinates, Endpoint, Trip } from './trip';

type Reach = { readonly at: Coordinates; readonly from: Coordinates; readonly metres: number };

type Manoeuvre = Reach &
  (
    | { readonly sign: Turn }
    | { readonly sign: 'stop' | 'arrival'; readonly place: Endpoint }
    | { readonly sign: 'walk'; readonly place: Endpoint; readonly entrance?: string; readonly station?: true }
    | { readonly sign: 'take' | 'drop'; readonly rental: Rental }
    | { readonly sign: 'board' | 'alight'; readonly ride: Ride }
    | { readonly sign: 'stay' }
  );

type Mark = { readonly sign: 'stop' | 'arrival'; readonly place: Endpoint; readonly at: Coordinates };

type Item = { readonly step: Step } | Mark;

type Walked = { readonly last: Step | undefined; readonly manoeuvres: readonly Manoeuvre[] };

const stepsIn = (route: Itinerary, from: number, to?: number): readonly Item[] =>
  route.legs
    .slice(from, to)
    .flatMap((leg) => leg.steps ?? [])
    .map((step) => ({ step }));

const lastOf = <T>(items: readonly [T, ...T[]]): T => items.reduce((_, item) => item);

const lastPointOf = ({ legs }: Itinerary): Coordinates => lastOf(lastOf(legs).path);

const turnsOf = (route: Itinerary, trip: Trip): readonly Item[] => {
  const { stop } = route;
  return stop === undefined || trip.via === undefined
    ? stepsIn(route, 0)
    : [...stepsIn(route, 0, stop.after), { sign: 'stop', place: trip.via, at: stop.at }, ...stepsIn(route, stop.after)];
};

const reachedFrom = <T extends { readonly at: Coordinates }>(route: Itinerary, last: Step | undefined, mark: T): T & Reach => ({
  ...mark,
  from: last?.at ?? route.legs[0].path[0],
  metres: last?.distance ?? route.distance
});

const walkedTo =
  (route: Itinerary) =>
  ({ last, manoeuvres }: Walked, item: Item): Walked => {
    if (!('step' in item)) {
      return { last: undefined, manoeuvres: [...manoeuvres, reachedFrom(route, last, item)] };
    }
    const { turn, at } = item.step;
    return turn === 'depart'
      ? { last: item.step, manoeuvres }
      : { last: item.step, manoeuvres: [...manoeuvres, reachedFrom(route, last, { sign: turn, at })] };
  };

type Manoeuvres = readonly [...Manoeuvre[], Manoeuvre];

const turnedOf = (route: Itinerary, trip: Trip): Manoeuvres => {
  const { last, manoeuvres } = turnsOf(route, trip).reduce(walkedTo(route), { last: undefined, manoeuvres: [] });
  return [...manoeuvres, reachedFrom(route, last, { sign: 'arrival', place: trip.to, at: lastPointOf(route) })];
};

const walkTo = (leg: Leg, next: Leg | undefined, to: Endpoint): Manoeuvre => {
  const [from] = leg.path;
  const reach = { from, at: lastOf(leg.path), metres: leg.distance ?? 0 };
  if (next?.rental !== undefined) {
    return { ...reach, sign: 'walk', place: { kind: 'point', name: next.rental.from.name, at: reach.at }, station: true };
  }
  const ride = next?.ride;
  if (ride === undefined) {
    return { ...reach, sign: 'walk', place: to };
  }
  const place: Endpoint = { kind: 'point', name: ride.from, at: reach.at };
  return { ...reach, sign: 'walk', place, ...(ride.entrance === undefined ? {} : { entrance: ride.entrance.code }) };
};

const turnsAlong = (steps: readonly Step[], start: Coordinates): readonly Manoeuvre[] =>
  steps.flatMap((step, index) => {
    const previous = steps[index - 1];
    return step.turn === 'depart'
      ? []
      : [{ sign: step.turn, from: previous?.at ?? start, at: step.at, metres: previous?.distance ?? 0 }];
  });

const rentedOn = (leg: Leg, rental: Rental): readonly Manoeuvre[] => {
  const [from] = leg.path;
  const steps = leg.steps ?? [];
  const last = steps.at(-1);
  return [
    { sign: 'take', rental, from, at: from, metres: 0 },
    ...turnsAlong(steps, from),
    { sign: 'drop', rental, from: last?.at ?? from, at: lastOf(leg.path), metres: last?.distance ?? leg.distance ?? 0 }
  ];
};

const legOf =
  (route: Itinerary, trip: Trip) =>
  (leg: Leg, index: number): readonly Manoeuvre[] => {
    const [from] = leg.path;
    if (leg.rental !== undefined) {
      return rentedOn(leg, leg.rental);
    }
    if (leg.ride !== undefined) {
      const { ride } = leg;
      return [
        { sign: 'board', ride, from, at: from, metres: 0 },
        { sign: 'alight', ride, from, at: lastOf(leg.path), metres: 0 }
      ];
    }
    return route.legs[index - 1]?.ride?.stays === true
      ? [{ sign: 'stay', from, at: from, metres: 0 }]
      : [
          walkTo(
            leg,
            route.legs.slice(index + 1).find(({ ride, rental }) => ride !== undefined || rental !== undefined),
            trip.to
          )
        ];
  };

const stopOf = (route: Itinerary, trip: Trip, index: number): readonly Manoeuvre[] => {
  const { stop } = route;
  return stop === undefined || trip.via === undefined || stop.after !== index
    ? []
    : [{ sign: 'stop', place: trip.via, at: stop.at, from: stop.at, metres: 0 }];
};

const riddenOf = (route: Itinerary, trip: Trip): Manoeuvres => {
  const end = lastPointOf(route);
  const manoeuvres = route.legs.flatMap((leg, index) => [...stopOf(route, trip, index), ...legOf(route, trip)(leg, index)]);
  return [...manoeuvres, { sign: 'arrival', place: trip.to, at: end, from: end, metres: 0 }];
};

const manoeuvresOf = (route: Itinerary, trip: Trip): Manoeuvres =>
  route.legs.some(({ ride, rental }) => ride !== undefined || rental !== undefined)
    ? riddenOf(route, trip)
    : turnedOf(route, trip);

export { lastPointOf, type Manoeuvre, manoeuvresOf };
