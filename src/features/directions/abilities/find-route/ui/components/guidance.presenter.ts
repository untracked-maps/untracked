import { type DurationWords, durationIn } from '../../../../ui/components/duration.presenter';
import type { Directions } from '../../domain/find-route';
import { type Itinerary, minutesOf, type Step, type Turn } from '../../domain/itinerary';
import type { Coordinates, Trip } from '../../domain/trip';
import { lengthText, nameOf } from './directions.presenter';
import { clockText } from './trip-time.presenter';

type Sign = Turn | 'stop' | 'arrival';

type GuidanceWords = DurationWords & {
  readonly turns: Readonly<Record<Turn, () => string>>;
  readonly arrivalAt: (destination: string) => string;
  readonly stopAt: (stop: string) => string;
  readonly position: () => string;
  readonly now: () => string;
};

type Clock = { readonly locale: string; readonly timeZone: string };

type Manoeuvre = {
  readonly sign: Sign;
  readonly instruction: string;
  readonly at: Coordinates;
  readonly from: Coordinates;
  readonly metres: number;
};

type Panel = {
  readonly sign: Sign;
  readonly distance: string;
  readonly instruction: string;
  readonly next: string | undefined;
};

type Line = {
  readonly instruction: string;
  readonly distance: string;
  readonly current: boolean;
};

type GuidanceView = {
  readonly panel: Panel;
  readonly steps: readonly Line[];
  readonly framed: readonly [Coordinates, Coordinates];
  readonly arrival: string;
  readonly duration: string;
  readonly distance: string;
};

type Mark = { readonly sign: 'stop' | 'arrival'; readonly at: Coordinates; readonly instruction: string };

type Item = { readonly step: Step } | Mark;

type Walked = { readonly last: Step | undefined; readonly manoeuvres: readonly Manoeuvre[] };

const NOW_UNDER_METRES = 30;

const stepsIn = (route: Itinerary, from: number, to?: number): readonly Item[] =>
  route.legs
    .slice(from, to)
    .flatMap((leg) => leg.steps ?? [])
    .map((step) => ({ step }));

const lastPointOf = ({ legs }: Itinerary): Coordinates => legs.reduce((_, leg) => leg).path.reduce((_, point) => point);

const turnsOf = (route: Itinerary, trip: Trip, words: GuidanceWords): readonly Item[] => {
  const { stop } = route;
  return stop === undefined || trip.via === undefined
    ? stepsIn(route, 0)
    : [
        ...stepsIn(route, 0, stop.after),
        { sign: 'stop', at: stop.at, instruction: words.stopAt(nameOf(trip.via, words.position())) },
        ...stepsIn(route, stop.after)
      ];
};

const reachedFrom = (route: Itinerary, last: Step | undefined, mark: Omit<Manoeuvre, 'from' | 'metres'>): Manoeuvre => ({
  ...mark,
  from: last?.at ?? route.legs[0].path[0],
  metres: last?.distance ?? route.distance
});

const walkedTo =
  (route: Itinerary, words: GuidanceWords) =>
  ({ last, manoeuvres }: Walked, item: Item): Walked => {
    if (!('step' in item)) {
      return { last: undefined, manoeuvres: [...manoeuvres, reachedFrom(route, last, item)] };
    }
    const { turn, at } = item.step;
    return turn === 'depart'
      ? { last: item.step, manoeuvres }
      : {
          last: item.step,
          manoeuvres: [...manoeuvres, reachedFrom(route, last, { sign: turn, at, instruction: words.turns[turn]() })]
        };
  };

const manoeuvresOf = (route: Itinerary, trip: Trip, words: GuidanceWords): readonly [...Manoeuvre[], Manoeuvre] => {
  const { last, manoeuvres } = turnsOf(route, trip, words).reduce(walkedTo(route, words), {
    last: undefined,
    manoeuvres: []
  });
  const arrival = reachedFrom(route, last, {
    sign: 'arrival',
    at: lastPointOf(route),
    instruction: words.arrivalAt(nameOf(trip.to, words.position()))
  });
  return [...manoeuvres, arrival];
};

const lineOf =
  (locale: string) =>
  ({ instruction, metres }: Manoeuvre, index: number): Line => ({
    instruction,
    distance: lengthText(metres, locale),
    current: index === 0
  });

const distanceText = (metres: number, words: GuidanceWords, locale: string): string =>
  metres < NOW_UNDER_METRES ? words.now() : lengthText(metres, locale);

type Guided = { readonly route: Itinerary; readonly arrival: Date; readonly trip: Trip };

const viewOf = ({ route, arrival, trip }: Guided, words: GuidanceWords, clock: Clock): GuidanceView => {
  const manoeuvres = manoeuvresOf(route, trip, words);
  const [first, second] = manoeuvres;
  return {
    panel: {
      sign: first.sign,
      distance: distanceText(first.metres, words, clock.locale),
      instruction: first.instruction,
      next: second?.instruction
    },
    steps: manoeuvres.map(lineOf(clock.locale)),
    framed: [first.from, first.at],
    arrival: clockText(arrival, clock.locale, clock.timeZone),
    duration: durationIn(minutesOf(route), words),
    distance: lengthText(route.distance, clock.locale)
  };
};

const guidanceViewOf = (directions: Directions, words: GuidanceWords, clock: Clock): GuidanceView | undefined =>
  directions.kind === 'routed' && directions.guidance?.kind === 'guided'
    ? viewOf({ ...directions.guidance, trip: directions.trip }, words, clock)
    : undefined;

export { type GuidanceWords, guidanceViewOf, type Sign };
