import { type DurationWords, durationIn } from '../../../../ui/components/duration.presenter';
import type { Directions } from '../../domain/find-route';
import { type Itinerary, minutesOf, type Turn } from '../../domain/itinerary';
import { type Manoeuvre, manoeuvresOf } from '../../domain/manoeuvres';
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

const NOW_UNDER_METRES = 30;

type Worded = Manoeuvre & { readonly instruction: string };

const instructionOf = (manoeuvre: Manoeuvre, words: GuidanceWords): string => {
  if (manoeuvre.sign === 'stop' || manoeuvre.sign === 'arrival') {
    const name = nameOf(manoeuvre.place, words.position());
    return manoeuvre.sign === 'stop' ? words.stopAt(name) : words.arrivalAt(name);
  }
  return words.turns[manoeuvre.sign]();
};

const wordedOf = (route: Itinerary, trip: Trip, words: GuidanceWords): readonly [Worded, ...Worded[]] => {
  const worded = (manoeuvre: Manoeuvre): Worded => ({ ...manoeuvre, instruction: instructionOf(manoeuvre, words) });
  const [first, ...others] = manoeuvresOf(route, trip);
  return [worded(first), ...others.map(worded)];
};

const lineOf =
  (locale: string) =>
  ({ instruction, metres }: Worded, index: number): Line => ({
    instruction,
    distance: lengthText(metres, locale),
    current: index === 0
  });

const distanceText = (metres: number, words: GuidanceWords, locale: string): string =>
  metres < NOW_UNDER_METRES ? words.now() : lengthText(metres, locale);

type Guided = { readonly route: Itinerary; readonly arrival: Date; readonly trip: Trip };

const viewOf = ({ route, arrival, trip }: Guided, words: GuidanceWords, clock: Clock): GuidanceView => {
  const manoeuvres = wordedOf(route, trip, words);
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
