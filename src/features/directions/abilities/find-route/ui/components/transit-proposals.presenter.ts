import type { DurationWords } from '../../../../ui/components/duration.presenter';
import type { Directions } from '../../domain/find-route';
import type { Itinerary, LineKind, Ride } from '../../domain/itinerary';
import type { Label, Proposal } from '../../domain/transit-proposals';
import { durationText } from './directions.presenter';
import { priceText } from './fare.presenter';
import { clockText } from './trip-time.presenter';

type ProposalWords = DurationWords & {
  readonly arrival: (time: string, distance: string) => string;
  readonly departure: (time: string, distance: string) => string;
  readonly badges: Readonly<Record<LineKind, (name: string) => string>>;
  readonly spoken: Readonly<Record<LineKind, (name: string) => string>>;
  readonly followedBy: (first: string, next: string) => string;
  readonly span: (start: string, end: string) => string;
  readonly card: (duration: string, start: string, end: string, lines: string) => string;
  readonly labels: Readonly<Record<Label, () => string>>;
  readonly labelled: (label: string, card: string) => string;
  readonly priced: (card: string, price: string) => string;
  readonly leavesIn: (station: string, minutes: string) => string;
  readonly leavesNow: (station: string) => string;
  readonly leavesNowThen: (station: string, minutes: string) => string;
  readonly passes: (station: string, times: string) => string;
  readonly train: (station: string, time: string, terminus: string) => string;
};

type Badge = {
  readonly kind: 'line';
  readonly text: string;
  readonly spoken: string;
  readonly background: string;
  readonly color: string;
};

type Link = { readonly kind: 'walk' } | Badge;

type ProposalCard = {
  readonly rank: number;
  readonly chosen: boolean;
  readonly chain: readonly Link[];
  readonly duration: string;
  readonly times: string;
  readonly departures: string;
  readonly badge: string;
  readonly price: string;
  readonly label: string;
};

type Clock = { readonly locale: string; readonly timeZone: string; readonly now: Date; readonly timed?: boolean };

const MINUTE = 60_000;

const ridesOf = ({ legs }: Itinerary): readonly Ride[] => legs.flatMap(({ ride }) => (ride === undefined ? [] : [ride]));

const badgeOf = ({ line: { kind, name, color, textColor } }: Ride, words: ProposalWords): Badge => ({
  kind: 'line',
  text: words.badges[kind](name),
  spoken: words.spoken[kind](name),
  background: `#${color}`,
  color: `#${textColor}`
});

const chainOf = ({ legs }: Itinerary, words: ProposalWords): readonly Link[] =>
  legs.flatMap(({ mode, ride }): readonly Link[] => {
    if (ride !== undefined) {
      return [badgeOf(ride, words)];
    }
    return mode === 'walk' ? [{ kind: 'walk' }] : [];
  });

const listOf = (items: readonly string[], locale: string): string => new Intl.ListFormat(locale).format(items);

const leavingText = (station: string, minutes: readonly number[], words: ProposalWords, locale: string): string => {
  const [first = 0, ...later] = minutes;
  if (first > 0) {
    return words.leavesIn(station, listOf(minutes.map(String), locale));
  }
  return later.length === 0 ? words.leavesNow(station) : words.leavesNowThen(station, listOf(later.map(String), locale));
};

const busText = (ride: Ride, proposal: Proposal, words: ProposalWords, clock: Clock): string => {
  if (clock.timed === true) {
    const passing = proposal.departures.flatMap((route) =>
      ridesOf(route)
        .slice(0, 1)
        .map(({ departure }) => clockText(departure, clock.locale, clock.timeZone))
    );
    return words.passes(ride.from, listOf(passing, clock.locale));
  }
  const minutes = proposal.departures.map(({ departure }) => Math.round((departure.getTime() - clock.now.getTime()) / MINUTE));
  return leavingText(ride.from, minutes, words, clock.locale);
};

const departuresText = (proposal: Proposal, words: ProposalWords, clock: Clock): string => {
  const [ride] = ridesOf(proposal.route);
  if (ride === undefined) {
    return '';
  }
  return ride.line.kind === 'rail'
    ? words.train(ride.from, clockText(ride.departure, clock.locale, clock.timeZone), ride.headsign)
    : busText(ride, proposal, words, clock);
};

const linesText = (route: Itinerary, words: ProposalWords): string =>
  ridesOf(route)
    .map((ride) => badgeOf(ride, words).spoken)
    .reduce((all, line) => (all === '' ? line : words.followedBy(all, line)), '');

const badgeText = ({ label }: Proposal, words: ProposalWords): string => (label === undefined ? '' : words.labels[label]());

const labelledText = (badge: string, card: string, words: ProposalWords): string =>
  badge === '' ? card : words.labelled(badge, card);

const pricedText = (card: string, price: string, words: ProposalWords): string =>
  price === '' ? card : words.priced(card, price);

const cardOf =
  (chosen: Itinerary | undefined, timed: boolean, words: ProposalWords, clock: Clock) =>
  (proposal: Proposal): ProposalCard => {
    const { route } = proposal;
    const badge = badgeText(proposal, words);
    const price = priceText(route.fare, clock.locale);
    const start = clockText(route.departure, clock.locale, clock.timeZone);
    const end = clockText(route.arrival, clock.locale, clock.timeZone);
    const duration = durationText(route, words);
    return {
      rank: proposal.rank,
      chosen: route === chosen,
      chain: chainOf(route, words),
      duration,
      times: words.span(start, end),
      departures: departuresText(proposal, words, { ...clock, timed }),
      badge,
      price,
      label: labelledText(badge, pricedText(words.card(duration, start, end, linesText(route, words)), price, words), words)
    };
  };

const proposalsOf = (directions: Directions, words: ProposalWords, clock: Clock): readonly ProposalCard[] =>
  directions.kind === 'routed'
    ? (directions.proposals ?? []).map(cardOf(directions.routes.transit, directions.trip.when !== undefined, words, clock))
    : [];

export { type Clock, type ProposalWords, proposalsOf };
