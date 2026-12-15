import type { Mode } from '../../../../domain/mode';
import { type DurationWords, durationIn } from '../../../../ui/components/duration.presenter';
import type { Directions } from '../../domain/find-route';
import type { Rerouting } from '../../domain/guiding';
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
  readonly arrived: () => string;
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

type Follow = { readonly at: Coordinates; readonly heading: number; readonly zoom: number };

type GuidanceView = {
  readonly panel: Panel;
  readonly current: number;
  readonly first: boolean;
  readonly last: boolean;
  readonly arrived: boolean;
  readonly off: boolean;
  readonly rerouting: Rerouting | undefined;
  readonly mode: Mode;
  readonly steps: readonly Line[];
  readonly follow: Follow;
  readonly arrival: string;
  readonly duration: string;
  readonly distance: string;
};

const NOW_UNDER_METRES = 30;

const ZOOMS: Readonly<Record<Mode, number>> = { walk: 17.6, bike: 17, transit: 16.5, car: 16.3 };

const DEGREES_PER_HALF_TURN = 180;

const headingOf = (from: Coordinates, to: Coordinates): number =>
  (Math.atan2(
    (to.longitude - from.longitude) * Math.cos((from.latitude * Math.PI) / DEGREES_PER_HALF_TURN),
    to.latitude - from.latitude
  ) *
    DEGREES_PER_HALF_TURN) /
  Math.PI;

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

type Guided = {
  readonly route: Itinerary;
  readonly arrival: Date;
  readonly trip: Trip;
  readonly current: number;
  readonly arrived: boolean;
  readonly off?: Coordinates;
  readonly rerouting?: Rerouting;
  readonly mode: Mode;
};

const shownOf = (manoeuvres: readonly [Worded, ...Worded[]], current: number): Worded =>
  manoeuvres.reduce((shown, manoeuvre, index) => (index <= current ? manoeuvre : shown));

const panelOf = (manoeuvres: readonly [Worded, ...Worded[]], guided: Guided, words: GuidanceWords, locale: string): Panel => {
  const shown = shownOf(manoeuvres, guided.current);
  return guided.arrived
    ? {
        sign: 'arrival',
        distance: words.arrived(),
        instruction: nameOf(guided.trip.to, words.position()),
        next: undefined
      }
    : {
        sign: shown.sign,
        distance: distanceText(shown.metres, words, locale),
        instruction: shown.instruction,
        next: manoeuvres[guided.current + 1]?.instruction
      };
};

const viewOf = (guided: Guided, words: GuidanceWords, clock: Clock): GuidanceView => {
  const { route, arrival, trip, current, arrived, off, rerouting, mode } = guided;
  const manoeuvres = wordedOf(route, trip, words);
  const shown = shownOf(manoeuvres, current);
  return {
    panel: panelOf(manoeuvres, guided, words, clock.locale),
    current,
    first: current === 0,
    last: current === manoeuvres.length - 1,
    arrived,
    off: off !== undefined,
    rerouting,
    mode,
    steps: manoeuvres.map(lineOf(clock.locale, current)),
    follow: { at: off ?? (arrived ? shown.at : shown.from), heading: headingOf(shown.from, shown.at), zoom: ZOOMS[mode] },
    arrival: clockText(arrival, clock.locale, clock.timeZone),
    duration: durationIn(minutesOf(route), words),
    distance: lengthText(route.distance, clock.locale)
  };
};

const guidanceViewOf = (directions: Directions, words: GuidanceWords, clock: Clock): GuidanceView | undefined =>
  directions.kind === 'routed' && directions.guidance?.kind === 'guided'
    ? viewOf({ ...directions.guidance, trip: directions.trip, mode: directions.mode }, words, clock)
    : undefined;

export { type Follow, type GuidanceWords, guidanceViewOf, NOW_UNDER_METRES, type Sign, shownOf, wordedOf };
