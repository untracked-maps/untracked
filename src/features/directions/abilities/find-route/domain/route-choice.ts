import { MODES, type Mode } from '../../../domain/mode';
import { type Itineraries, type Itinerary, minutesOf } from './itinerary';
import { type Proposal, proposalsAmong, warned } from './transit-proposals';
import type { Trip } from './trip';

type Compared =
  | { readonly kind: 'slower' | 'faster'; readonly minutes: number }
  | { readonly kind: 'as long'; readonly longer: number };

type OtherRoute = {
  readonly rank: number;
  readonly route: Itinerary;
  readonly compared: Compared;
};

type RouteChoice = {
  readonly route: Itinerary;
  readonly fastest: boolean;
  readonly others: readonly OtherRoute[];
  readonly proposals: readonly Proposal[];
};

type WithoutRental = 'useless' | 'down' | 'stop';

type Unrouted = 'none' | 'down';

type Found = Partial<Record<Mode, Itineraries | Unrouted>> & { readonly withoutRental?: WithoutRental | undefined };

type Routes = Partial<Record<Mode, Itinerary>>;

type Chosen = {
  readonly mode: Mode;
  readonly rank: number;
  readonly detail: boolean;
  readonly departure: number;
  readonly step?: number;
};

type Routed = {
  readonly kind: 'routed';
  readonly trip: Trip;
  readonly mode: Mode;
  readonly routes: Routes;
  readonly fastest: boolean;
  readonly others: readonly OtherRoute[];
  readonly proposals?: readonly Proposal[];
  readonly detail?: true;
  readonly step?: number;
  readonly withoutRental?: WithoutRental;
  readonly unrouted?: Partial<Record<Mode, Unrouted>>;
};

const OTHERS_AT_MOST = 2;

const durationOf = ({ departure, arrival }: Itinerary): number => arrival.getTime() - departure.getTime();

const byDuration = (one: Itinerary, other: Itinerary): number => durationOf(one) - durationOf(other);

const comparedWith =
  (chosen: Itinerary) =>
  (other: Itinerary): Compared => {
    const minutes = minutesOf(other) - minutesOf(chosen);
    if (minutes > 0) {
      return { kind: 'slower', minutes };
    }
    if (minutes < 0) {
      return { kind: 'faster', minutes: -minutes };
    }
    return { kind: 'as long', longer: other.distance - chosen.distance };
  };

const fastestOf = (routes: Itineraries): Itinerary =>
  routes.reduce((fastest, route) => (durationOf(route) < durationOf(fastest) ? route : fastest));

const choiceAmong = (routes: Itineraries, rank: number): RouteChoice => {
  const shown = routes
    .toSorted(byDuration)
    .slice(0, OTHERS_AT_MOST + 1)
    .map((route, shownRank) => ({ rank: shownRank, route }));
  const chosen = shown.find((one) => one.rank === rank) ?? { rank: 0, route: fastestOf(routes) };
  const others = shown
    .filter((other) => other.rank !== chosen.rank)
    .map(({ rank: otherRank, route }) => ({ rank: otherRank, route, compared: comparedWith(chosen.route)(route) }));
  return {
    route: chosen.route,
    fastest: others.length > 0 && others.every(({ compared }) => compared.kind !== 'faster'),
    others,
    proposals: []
  };
};

const taken = (proposal: Proposal, departure: number): Proposal =>
  warned({ ...proposal, route: proposal.departures[departure] ?? proposal.route });

type Taken = Pick<Chosen, 'rank' | 'departure'>;

const proposalAmong = (routes: Itineraries, { rank, departure }: Taken, arriveBy: boolean): RouteChoice => {
  const proposals = proposalsAmong(routes, arriveBy).map((proposal) =>
    proposal.rank === rank ? taken(proposal, departure) : proposal
  );
  return {
    route: (proposals[rank] ?? proposals[0])?.route ?? routes[0],
    fastest: false,
    others: [],
    proposals
  };
};

const choiceOf = (mode: Mode, routes: Itineraries, chosen: Taken, arriveBy: boolean): RouteChoice =>
  mode === 'transit' ? proposalAmong(routes, chosen, arriveBy) : choiceAmong(routes, chosen.rank);

const framedIn = ({ legs }: Itinerary, step: number | undefined): { readonly step?: number } =>
  step === undefined || legs[step] === undefined ? {} : { step };

const FIRST: Taken = { rank: 0, departure: 0 };

const unroutedIn = (routes: Found): readonly (readonly [Mode, Unrouted])[] =>
  MODES.flatMap((mode) => {
    const found = routes[mode];
    return typeof found === 'string' ? [[mode, found] as const] : [];
  });

const chosenIn = (trip: Trip, routes: Found, chosen: Chosen): Routed => {
  const { mode } = chosen;
  const entries = MODES.flatMap((each) => {
    const found = routes[each];
    return found === undefined || typeof found === 'string'
      ? []
      : [{ mode: each, choice: choiceOf(each, found, each === mode ? chosen : FIRST, trip.when?.kind === 'arrive') }];
  });
  const unrouted = unroutedIn(routes);
  const shown = entries.find((entry) => entry.mode === mode)?.choice;
  return {
    kind: 'routed',
    trip,
    mode,
    routes: Object.fromEntries(entries.map((entry) => [entry.mode, entry.choice.route])),
    fastest: shown?.fastest ?? false,
    others: shown?.others ?? [],
    ...(shown === undefined || shown.proposals.length === 0
      ? {}
      : { proposals: shown.proposals, ...(chosen.detail ? { detail: true, ...framedIn(shown.route, chosen.step) } : {}) }),
    ...(routes.withoutRental === undefined ? {} : { withoutRental: routes.withoutRental }),
    ...(unrouted.length === 0 ? {} : { unrouted: Object.fromEntries(unrouted) })
  };
};

export { type Chosen, type Compared, chosenIn, type Found, type Routed, type Unrouted, type WithoutRental };
