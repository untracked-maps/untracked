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

type Progress = 'done' | 'current' | 'coming';

type Line = {
  readonly instruction: string;
  readonly distance: string;
  readonly progress: Progress;
};

type GuidanceView = {
  readonly panel: Panel;
  readonly current: number;
  readonly first: boolean;
  readonly last: boolean;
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

const progressOf = (index: number, current: number): Progress => {
  if (index < current) {
    return 'done';
  }
  return index === current ? 'current' : 'coming';
};

const lineOf =
  (locale: string, current: number) =>
  ({ instruction, metres }: Worded, index: number): Line => ({
    instruction,
    distance: lengthText(metres, locale),
    progress: progressOf(index, current)
  });

const distanceText = (metres: number, words: GuidanceWords, locale: string): string =>
  metres < NOW_UNDER_METRES ? words.now() : lengthText(metres, locale);

type Guided = { readonly route: Itinerary; readonly arrival: Date; readonly trip: Trip; readonly current: number };

const viewOf = ({ route, arrival, trip, current }: Guided, words: GuidanceWords, clock: Clock): GuidanceView => {
  const manoeuvres = wordedOf(route, trip, words);
  const shown = manoeuvres[current] ?? manoeuvres[0];
  return {
    panel: {
      sign: shown.sign,
      distance: distanceText(shown.metres, words, clock.locale),
      instruction: shown.instruction,
      next: manoeuvres[current + 1]?.instruction
    },
    current,
    first: current === 0,
    last: current === manoeuvres.length - 1,
    steps: manoeuvres.map(lineOf(clock.locale, current)),
    framed: [shown.from, shown.at],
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
