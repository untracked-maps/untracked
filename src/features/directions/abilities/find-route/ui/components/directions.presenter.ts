import { MODES, type Mode } from '../../../../domain/mode';
import { type DurationWords, durationIn } from '../../../../ui/components/duration.presenter';
import type { Directions } from '../../domain/find-route';
import { type Itinerary, minutesOf } from '../../domain/itinerary';
import type { Coordinates, Endpoint, Trip } from '../../domain/trip';
import type { RoutesOnMap } from './route-layers';
import { clockText } from './trip-time.presenter';

type Words = DurationWords & {
  readonly arrival: (time: string, distance: string) => string;
  readonly departure: (time: string, distance: string) => string;
};

type Tab = {
  readonly mode: Mode;
  readonly duration: string | undefined;
};

type Summary = {
  readonly duration: string;
  readonly arrival: string;
  readonly fastest: boolean;
};

const METRES_UP_TO = 950;
const TENTHS_UP_TO = 9500;
const METRES_PER_KILOMETRE = 1000;
const ROUNDED_METRES = 10;

const durationText = (route: Itinerary, words: Words): string => durationIn(minutesOf(route), words);

const lengthIn = (locale: string, unit: 'meter' | 'kilometer', value: number, digits: number): string =>
  value.toLocaleString(locale, { style: 'unit', unit, minimumFractionDigits: digits, maximumFractionDigits: digits });

const lengthText = (metres: number, locale: string): string => {
  if (metres < METRES_UP_TO) {
    return lengthIn(locale, 'meter', Math.round(metres / ROUNDED_METRES) * ROUNDED_METRES, 0);
  }
  return metres < TENTHS_UP_TO
    ? lengthIn(locale, 'kilometer', metres / METRES_PER_KILOMETRE, 1)
    : lengthIn(locale, 'kilometer', Math.round(metres / METRES_PER_KILOMETRE), 0);
};

const tabsOf = (directions: Directions, words: Words): readonly Tab[] =>
  MODES.map((mode) => {
    const route = directions.kind === 'routed' ? directions.routes[mode] : undefined;
    return { mode, duration: route === undefined ? undefined : durationText(route, words) };
  });

type Place = { readonly locale: string; readonly timeZone: string };

const timesOf = (trip: Trip, route: Itinerary, words: Words, { locale, timeZone }: Place): string =>
  trip.when?.kind === 'arrive'
    ? words.departure(clockText(route.departure, locale, timeZone), lengthText(route.distance, locale))
    : words.arrival(clockText(route.arrival, locale, timeZone), lengthText(route.distance, locale));

const summaryOf = (directions: Directions, words: Words, locale: string, timeZone: string): Summary | undefined => {
  if (directions.kind !== 'routed') {
    return undefined;
  }
  const route = directions.routes[directions.mode];
  return route === undefined
    ? undefined
    : {
        duration: durationText(route, words),
        arrival: timesOf(directions.trip, route, words, { locale, timeZone }),
        fastest: directions.fastest
      };
};

const nameOf = (end: Endpoint, position: string): string => (end.kind === 'point' ? end.name : position);

const pointsOf = ({ legs: [{ path }, ...others] }: Itinerary): readonly [Coordinates, ...Coordinates[]] => [
  ...path,
  ...others.flatMap((leg) => leg.path)
];

const routePointsOf = ({ chosen, others }: RoutesOnMap): readonly [Coordinates, ...Coordinates[]] => [
  ...pointsOf(chosen),
  ...others.flatMap(({ route }) => pointsOf(route))
];

const tripOf = (directions: Directions): Trip | undefined => (directions.kind === 'closed' ? undefined : directions.trip);

export { durationText, lengthText, nameOf, pointsOf, routePointsOf, summaryOf, tabsOf, tripOf, type Words };
