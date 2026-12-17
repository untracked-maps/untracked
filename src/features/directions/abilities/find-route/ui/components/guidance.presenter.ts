import type { Mode } from '../../../../domain/mode';
import { type DurationWords, durationIn } from '../../../../ui/components/duration.presenter';
import type { Directions } from '../../domain/find-route';
import { type Itinerary, minutesOf, type Turn } from '../../domain/itinerary';
import { type Manoeuvre, manoeuvresOf } from '../../domain/manoeuvres';
import type { Rerouting } from '../../domain/rerouting';
import type { Coordinates, Trip } from '../../domain/trip';
import { lengthText, nameOf } from './directions.presenter';
import { isLegged, type LegPanel, type LegWords, legInstructionOf, legPanelOf } from './guidance-legs.presenter';
import { clockText } from './trip-time.presenter';

type Sign = Manoeuvre['sign'];

type GuidanceWords = DurationWords & {
  readonly turns: Readonly<Record<Turn, () => string>>;
  readonly arrivalAt: (destination: string) => string;
  readonly stopAt: (stop: string) => string;
  readonly position: () => string;
  readonly now: () => string;
  readonly arrived: () => string;
  readonly legs: LegWords;
};

type Clock = { readonly locale: string; readonly timeZone: string };

type Panel = Omit<LegPanel, 'figure' | 'stops'> & {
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
  readonly stops?: readonly string[];
};

type Follow = { readonly at: Coordinates; readonly heading: number; readonly zoom: number };

type GuidanceView = {
  readonly panel: Panel;
  readonly current: number;
  readonly first: boolean;
  readonly last: boolean;
  readonly arrived: boolean;
  readonly leavable: boolean;
  readonly off: boolean;
  readonly rerouting: Rerouting | undefined;
  readonly walking: string;
  readonly mode: Mode;
  readonly rented: boolean;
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
  if (isLegged(manoeuvre)) {
    return legInstructionOf(manoeuvre, words.legs, words.position());
  }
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

const figuredOf = (manoeuvre: Worded, figure: string, words: GuidanceWords, clock: Clock): LegPanel =>
  isLegged(manoeuvre) ? legPanelOf(manoeuvre, figure, words.legs, clock) : { figure };

const lineOf =
  (words: GuidanceWords, clock: Clock, current: number) =>
  (manoeuvre: Worded, index: number): Line => {
    const length = manoeuvre.metres === 0 ? '' : lengthText(manoeuvre.metres, clock.locale);
    const { figure, stops } = figuredOf(manoeuvre, length, words, clock);
    return {
      instruction: manoeuvre.instruction,
      distance: figure,
      progress: progressOf(index, current),
      ...(stops === undefined ? {} : { stops })
    };
  };

const distanceText = (metres: number, words: GuidanceWords, locale: string): string =>
  metres < NOW_UNDER_METRES ? words.now() : lengthText(metres, locale);

type Guided = {
  readonly route: Itinerary;
  readonly arrival: Date;
  readonly trip: Trip;
  readonly current: number;
  readonly arrived: boolean;
  readonly leavable: boolean;
  readonly off?: Coordinates;
  readonly rerouting?: Rerouting;
  readonly instead?: Itinerary;
  readonly mode: Mode;
};

const shownOf = (manoeuvres: readonly [Worded, ...Worded[]], current: number): Worded =>
  manoeuvres.reduce((shown, manoeuvre, index) => (index <= current ? manoeuvre : shown));

const panelOf = (manoeuvres: readonly [Worded, ...Worded[]], guided: Guided, words: GuidanceWords, clock: Clock): Panel => {
  if (guided.arrived) {
    return {
      sign: 'arrival',
      distance: words.arrived(),
      instruction: nameOf(guided.trip.to, words.position()),
      next: undefined
    };
  }
  const shown = shownOf(manoeuvres, guided.current);
  const { figure, stops: _, ...leg } = figuredOf(shown, distanceText(shown.metres, words, clock.locale), words, clock);
  return {
    ...leg,
    sign: shown.sign,
    distance: figure,
    instruction: shown.instruction,
    next: manoeuvres[guided.current + 1]?.instruction
  };
};

const viewOf = (guided: Guided, words: GuidanceWords, clock: Clock): GuidanceView => {
  const { route, arrival, trip, current, arrived, leavable, off, rerouting, instead, mode } = guided;
  const manoeuvres = wordedOf(route, trip, words);
  const shown = shownOf(manoeuvres, current);
  return {
    panel: panelOf(manoeuvres, guided, words, clock),
    current,
    first: current === 0,
    last: current === manoeuvres.length - 1,
    arrived,
    leavable,
    off: off !== undefined,
    rerouting,
    walking: instead === undefined ? '' : durationIn(minutesOf(instead), words),
    mode,
    rented: route.legs.some(({ rental }) => rental !== undefined),
    steps: manoeuvres.map(lineOf(words, clock, current)),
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
