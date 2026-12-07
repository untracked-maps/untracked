import type { Directions } from '../../domain/find-route';
import { type Itinerary, MODES, type Mode } from '../../domain/itinerary';
import type { Coordinates, Endpoint, Trip } from '../../domain/trip';

type Words = {
  readonly minutes: (minutes: number) => string;
  readonly hours: (hours: number, minutes: string) => string;
  readonly arrival: (time: string, distance: string) => string;
};

type Tab = {
  readonly mode: Mode;
  readonly duration: string | undefined;
};

type Summary = {
  readonly duration: string;
  readonly arrival: string;
};

const MILLISECONDS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;
const METRES_UP_TO = 950;
const TENTHS_UP_TO = 9500;
const METRES_PER_KILOMETRE = 1000;
const ROUNDED_METRES = 10;

const minutesOf = ({ departure, arrival }: Itinerary): number =>
  Math.max(1, Math.round((arrival.getTime() - departure.getTime()) / MILLISECONDS_PER_MINUTE));

const durationText = (route: Itinerary, words: Words): string => {
  const minutes = minutesOf(route);
  return minutes < MINUTES_PER_HOUR
    ? words.minutes(minutes)
    : words.hours(Math.floor(minutes / MINUTES_PER_HOUR), String(minutes % MINUTES_PER_HOUR).padStart(2, '0'));
};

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

const timeText = (time: Date, locale: string): string =>
  time.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });

const tabsOf = (directions: Directions, words: Words): readonly Tab[] =>
  MODES.map((mode) => {
    const route = directions.kind === 'routed' ? directions.routes[mode] : undefined;
    return { mode, duration: route === undefined ? undefined : durationText(route, words) };
  });

const routeShownOf = (directions: Directions): Itinerary | undefined =>
  directions.kind === 'routed' ? directions.routes[directions.mode] : undefined;

const summaryOf = (directions: Directions, words: Words, locale: string): Summary | undefined => {
  const route = routeShownOf(directions);
  return route === undefined
    ? undefined
    : {
        duration: durationText(route, words),
        arrival: words.arrival(timeText(route.arrival, locale), lengthText(route.distance, locale))
      };
};

const nameOf = (end: Endpoint, position: string): string => (end.kind === 'point' ? end.name : position);

const routePointsOf = (route: Itinerary | undefined): readonly [Coordinates, ...Coordinates[]] | undefined => {
  if (route === undefined) {
    return undefined;
  }
  const [{ path }, ...others] = route.legs;
  return [...path, ...others.flatMap((leg) => leg.path)];
};

const tripOf = (directions: Directions): Trip | undefined => (directions.kind === 'closed' ? undefined : directions.trip);

export { nameOf, routePointsOf, routeShownOf, summaryOf, tabsOf, tripOf, type Words };
