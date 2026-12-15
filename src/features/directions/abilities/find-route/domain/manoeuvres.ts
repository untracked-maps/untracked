import type { Itinerary, Step, Turn } from './itinerary';
import type { Coordinates, Endpoint, Trip } from './trip';

type Reach = { readonly at: Coordinates; readonly from: Coordinates; readonly metres: number };

type Manoeuvre = Reach & ({ readonly sign: Turn } | { readonly sign: 'stop' | 'arrival'; readonly place: Endpoint });

type Mark = { readonly sign: 'stop' | 'arrival'; readonly place: Endpoint; readonly at: Coordinates };

type Item = { readonly step: Step } | Mark;

type Walked = { readonly last: Step | undefined; readonly manoeuvres: readonly Manoeuvre[] };

const stepsIn = (route: Itinerary, from: number, to?: number): readonly Item[] =>
  route.legs
    .slice(from, to)
    .flatMap((leg) => leg.steps ?? [])
    .map((step) => ({ step }));

const lastPointOf = ({ legs }: Itinerary): Coordinates => legs.reduce((_, leg) => leg).path.reduce((_, point) => point);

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

const manoeuvresOf = (route: Itinerary, trip: Trip): readonly [...Manoeuvre[], Manoeuvre] => {
  const { last, manoeuvres } = turnsOf(route, trip).reduce(walkedTo(route), { last: undefined, manoeuvres: [] });
  return [...manoeuvres, reachedFrom(route, last, { sign: 'arrival', place: trip.to, at: lastPointOf(route) })];
};

export { lastPointOf, type Manoeuvre, manoeuvresOf };
