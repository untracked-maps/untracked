import { m } from '#i18n/messages';
import { MODES, type Mode } from '../../../../domain/mode';
import { type DurationWords, durationIn } from '../../../../ui/components/duration.presenter';
import type { Directions } from '../../domain/find-route';
import { type Itinerary, minutesOf } from '../../domain/itinerary';
import type { Coordinates, Endpoint, Side, Trip } from '../../domain/trip';
import type { RoutesOnMap } from './route-layers';

type Words = DurationWords & {
  readonly arrival: (time: string, distance: string) => string;
  readonly departure: (time: string, distance: string) => string;
};

type Tab = {
  readonly mode: Mode;
  readonly duration: string | undefined;
};

const METRES_UP_TO = 950;
const TENTHS_UP_TO = 9500;
const METRES_PER_KILOMETRE = 1000;
const ROUNDED_METRES = 10;

const durationText = (route: Itinerary, words: Words): string => durationIn(minutesOf(route), words);

type UnitDisplay = 'short' | 'long';

const lengthIn =
  (locale: string, unitDisplay: UnitDisplay) =>
  (unit: 'meter' | 'kilometer', value: number, digits: number): string =>
    value.toLocaleString(locale, {
      style: 'unit',
      unit,
      unitDisplay,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    });

const lengthText = (metres: number, locale: string, unitDisplay: UnitDisplay = 'short'): string => {
  const length = lengthIn(locale, unitDisplay);
  if (metres < METRES_UP_TO) {
    return length('meter', Math.round(metres / ROUNDED_METRES) * ROUNDED_METRES, 0);
  }
  return metres < TENTHS_UP_TO
    ? length('kilometer', metres / METRES_PER_KILOMETRE, 1)
    : length('kilometer', Math.round(metres / METRES_PER_KILOMETRE), 0);
};

const durationOf = (directions: Directions, mode: Mode, words: Words): string | undefined => {
  if (directions.kind !== 'routed') {
    return undefined;
  }
  const route = directions.routes[mode];
  if (route === undefined) {
    return directions.unrouted?.[mode] === undefined ? undefined : '';
  }
  return durationText(route, words);
};

const walkingTimeOf = (directions: Directions, words: Words): string => durationOf(directions, 'walk', words) ?? '';

const tabsOf = (directions: Directions, words: Words): readonly Tab[] =>
  MODES.map((mode) => ({ mode, duration: durationOf(directions, mode, words) }));

const ENTRANCE_NAMES: Readonly<Record<Side, (inputs: { readonly lieu: string }) => string>> = {
  north: m.directions_entrance_north,
  south: m.directions_entrance_south,
  east: m.directions_entrance_east,
  west: m.directions_entrance_west
};

const nameOf = (end: Endpoint, position: string): string => {
  if (end.kind === 'position') {
    return position;
  }
  return end.entrance === undefined ? end.name : ENTRANCE_NAMES[end.entrance.side]({ lieu: end.name });
};

const pointsOf = ({ legs: [{ path }, ...others] }: Itinerary): readonly [Coordinates, ...Coordinates[]] => [
  ...path,
  ...others.flatMap((leg) => leg.path)
];

const routePointsOf = ({ chosen, others, step }: RoutesOnMap): readonly [Coordinates, ...Coordinates[]] => {
  const [first, ...rest] = step === undefined ? [] : (chosen.legs[step]?.path ?? []);
  return first === undefined ? [...pointsOf(chosen), ...others.flatMap(({ route }) => pointsOf(route))] : [first, ...rest];
};

const tripOf = (directions: Directions): Trip | undefined => (directions.kind === 'closed' ? undefined : directions.trip);

const endKey = (end: Endpoint | undefined): string =>
  end?.kind === 'point' ? `${end.at.longitude},${end.at.latitude}` : `${end?.kind}`;

const sheetSubjectOf = ({ from, via, to }: Trip, detailed: boolean): string =>
  [...[from, via, to].map(endKey), detailed].join(' ');

export { durationText, lengthText, nameOf, pointsOf, routePointsOf, sheetSubjectOf, tabsOf, tripOf, type Words, walkingTimeOf };
