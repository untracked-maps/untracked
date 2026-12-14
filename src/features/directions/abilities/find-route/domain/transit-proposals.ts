import { type Itineraries, type Itinerary, type Line, minutesOf } from './itinerary';
import { withStationsTold } from './station-advice';
import { type Warning, warningOf, withAlertsTold } from './traffic-alerts';

type Label = 'earliest' | 'fastest' | 'simplest';

type Proposal = {
  readonly rank: number;
  readonly route: Itinerary;
  readonly departures: Itineraries;
  readonly label?: Label;
  readonly warning?: Warning;
};

const PROPOSALS_AT_MOST = 4;
const NEXT_DEPARTURES_AT_MOST = 2;
const MINUTES_A_TRANSFER_SAVES = 5;
const MINUTE = 60_000;

const linesOf = ({ legs }: Itinerary): readonly Line[] => legs.flatMap(({ ride }) => (ride === undefined ? [] : [ride.line]));

const keysOf = (route: Itinerary): readonly string[] => linesOf(route).map(({ kind, name }) => `${kind} ${name}`);

const sameLines = (one: Itinerary, other: Itinerary): boolean => keysOf(one).join('>') === keysOf(other).join('>');

const takesLineAgain = (route: Itinerary): boolean => new Set(keysOf(route)).size < keysOf(route).length;

const ridesOf = (route: Itinerary): number => linesOf(route).length;

const minuteOf = (time: Date): number => Math.floor(time.getTime() / MINUTE);

const earlinessOf =
  (arriveBy: boolean) =>
  ({ departure, arrival }: Itinerary): number =>
    arriveBy ? -minuteOf(departure) : minuteOf(arrival);

const byRank =
  (arriveBy: boolean) =>
  (one: Itinerary, other: Itinerary): number => {
    const earliness = earlinessOf(arriveBy);
    const cost = (route: Itinerary): number => earliness(route) + MINUTES_A_TRANSFER_SAVES * ridesOf(route);
    return cost(one) - cost(other) || earliness(one) - earliness(other);
  };

const bestOf = (routes: readonly Itinerary[], score: (route: Itinerary) => number): number => {
  const scores = routes.map(score);
  const best = Math.min(...scores);
  return scores.some((each) => each > best) ? scores.indexOf(best) : -1;
};

const labelsOf = (routes: readonly Itinerary[], arriveBy: boolean): ReadonlyMap<number, Label> => {
  const first = bestOf(routes, arriveBy ? minutesOf : earlinessOf(false));
  const simplest = bestOf(routes, ridesOf);
  return new Map<number, Label>([
    [simplest, 'simplest'],
    [first, arriveBy ? 'fastest' : 'earliest']
  ]);
};

const firstsOf = (ridden: readonly Itinerary[]): readonly Itinerary[] => {
  const firsts = ridden.filter((route, index) => ridden.findIndex((other) => sameLines(other, route)) === index);
  const once = firsts.filter((route) => !takesLineAgain(route));
  return once.length > 0 ? once : firsts;
};

const warned = ({ warning: _, ...proposal }: Proposal): Proposal => {
  const warning = warningOf(proposal.route);
  return warning === undefined ? proposal : { ...proposal, warning };
};

const proposalsAmong = (routes: Itineraries, arriveBy: boolean): readonly Proposal[] => {
  const ridden = routes.filter((route) => linesOf(route).length > 0).map((route) => withStationsTold(withAlertsTold(route)));
  const ranked = firstsOf(ridden).toSorted(byRank(arriveBy)).slice(0, PROPOSALS_AT_MOST);
  const labels = labelsOf(ranked, arriveBy);
  return ranked.map((route, rank) => {
    const label = labels.get(rank);
    const departures: Itineraries = [
      route,
      ...ridden.filter((other) => other !== route && sameLines(other, route)).slice(0, NEXT_DEPARTURES_AT_MOST)
    ];
    return warned(label === undefined ? { rank, route, departures } : { rank, route, departures, label });
  });
};

export { type Label, type Proposal, proposalsAmong, warned };
