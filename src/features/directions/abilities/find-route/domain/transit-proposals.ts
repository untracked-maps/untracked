import type { Itineraries, Itinerary, Line } from './itinerary';

type Proposal = {
  readonly rank: number;
  readonly route: Itinerary;
  readonly departures: Itineraries;
};

const PROPOSALS_AT_MOST = 4;
const NEXT_DEPARTURES_AT_MOST = 2;

const linesOf = ({ legs }: Itinerary): readonly Line[] => legs.flatMap(({ ride }) => (ride === undefined ? [] : [ride.line]));

const keyOf = (route: Itinerary): string => JSON.stringify(linesOf(route).map(({ kind, name }) => [kind, name]));

const sameLines = (one: Itinerary, other: Itinerary): boolean => keyOf(one) === keyOf(other);

const proposalsAmong = (routes: Itineraries): readonly Proposal[] => {
  const ridden = routes.filter((route) => linesOf(route).length > 0);
  return ridden
    .filter((route, index) => ridden.findIndex((other) => sameLines(other, route)) === index)
    .slice(0, PROPOSALS_AT_MOST)
    .map((route, rank) => ({
      rank,
      route,
      departures: [
        route,
        ...ridden.filter((other) => other !== route && sameLines(other, route)).slice(0, NEXT_DEPARTURES_AT_MOST)
      ]
    }));
};

export { type Proposal, proposalsAmong };
