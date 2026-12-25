import type { Rental, Ride } from '../../domain/itinerary';
import type { Manoeuvre } from '../../domain/manoeuvres';
import { nameOf } from './directions.presenter';
import { type Badge, type BadgeWords, badgeOf } from './line-badges.presenter';
import { placeOf, type StationWords } from './station-advice.presenter';
import { type AlertLine, type AlertWords, alertLinesOf, closedStopsOf } from './transit-alerts.presenter';
import { clockText } from './trip-time.presenter';

type LegWords = BadgeWords & {
  readonly alerts: AlertWords;
  readonly stations: StationWords;
  readonly walkTo: (place: string) => string;
  readonly walkToAccess: (place: string, code: string) => string;
  readonly walkToStation: (station: string) => string;
  readonly take: (system: string, from: string, to: string) => string;
  readonly drop: (system: string, station: string) => string;
  readonly board: (line: string, headsign: string) => string;
  readonly boardAt: (station: string, time: string) => string;
  readonly boardWhere: (place: string) => string;
  readonly alight: (station: string) => string;
  readonly stops: (count: number) => string;
  readonly arrivingAt: (time: string) => string;
  readonly exitBy: (code: string) => string;
  readonly stay: () => string;
  readonly closed: () => string;
};

type Clock = { readonly locale: string; readonly timeZone: string };

type Legged = Extract<Manoeuvre, { readonly sign: 'walk' | 'board' | 'alight' | 'stay' | 'take' | 'drop' }>;

type Walk = Extract<Manoeuvre, { readonly sign: 'walk' }>;

type LegPanel = {
  readonly figure: string;
  readonly detail?: string;
  readonly badge?: Badge;
  readonly round?: boolean;
  readonly alert?: AlertLine;
  readonly stops?: readonly string[];
};

const isLegged = (manoeuvre: Manoeuvre): manoeuvre is Legged =>
  manoeuvre.sign === 'walk' ||
  manoeuvre.sign === 'board' ||
  manoeuvre.sign === 'alight' ||
  manoeuvre.sign === 'stay' ||
  manoeuvre.sign === 'take' ||
  manoeuvre.sign === 'drop';

const stopsText = ({ stops }: Ride, words: LegWords): string => words.stops(stops.length + 1);

const walkInstructionOf = (manoeuvre: Walk, words: LegWords, position: string, entrance: boolean): string => {
  const place = nameOf(manoeuvre.place, position);
  if (manoeuvre.station === true) {
    return words.walkToStation(place);
  }
  return entrance && manoeuvre.entrance !== undefined ? words.walkToAccess(place, manoeuvre.entrance) : words.walkTo(place);
};

const rentalInstructionOf = (sign: 'take' | 'drop', { systemName, from, to }: Rental, words: LegWords): string =>
  sign === 'take' ? words.take(systemName, from.name, to.name) : words.drop(systemName, to.name);

const legInstructionOf = (manoeuvre: Legged, words: LegWords, position: string): string => {
  if (manoeuvre.sign === 'stay') {
    return words.stay();
  }
  if (manoeuvre.sign === 'walk') {
    return walkInstructionOf(manoeuvre, words, position, true);
  }
  if ('rental' in manoeuvre) {
    return rentalInstructionOf(manoeuvre.sign, manoeuvre.rental, words);
  }
  const { ride } = manoeuvre;
  return manoeuvre.sign === 'board'
    ? words.board(words.spoken[ride.line.kind](ride.line.name), ride.headsign)
    : words.alight(ride.to);
};

const boardDetail = (ride: Ride, words: LegWords, clock: Clock): string => {
  const at = words.boardAt(ride.from, clockText(ride.departure, clock.locale, clock.timeZone));
  const { board } = ride;
  return board === undefined ? at : [at, words.boardWhere(words.stations.places[placeOf(board.car, board.cars)]())].join(' · ');
};

const alightDetail = (ride: Ride, words: LegWords, clock: Clock): string =>
  [
    stopsText(ride, words),
    words.arrivingAt(clockText(ride.arrival, clock.locale, clock.timeZone)),
    ...(ride.exit === undefined || ride.stays === true ? [] : [words.exitBy(ride.exit.code)])
  ].join(' · ');

const passedOf = (ride: Ride, words: LegWords): readonly string[] => {
  const closed = closedStopsOf(ride);
  return ride.stops.map(({ name }) => (closed.has(name) ? `${name} · ${words.closed()}` : name));
};

const legPanelOf = (manoeuvre: Legged, figure: string, words: LegWords, clock: Clock): LegPanel => {
  if (manoeuvre.sign === 'stay') {
    return { figure: '' };
  }
  if (manoeuvre.sign === 'walk' || 'rental' in manoeuvre) {
    return { figure };
  }
  const { ride } = manoeuvre;
  const line = { badge: badgeOf(ride, words), round: ride.line.kind === 'subway' };
  if (manoeuvre.sign === 'alight') {
    return { figure: stopsText(ride, words), detail: alightDetail(ride, words, clock), ...line };
  }
  const [alert] = alertLinesOf(ride, words.alerts, clock);
  return {
    figure: clockText(ride.departure, clock.locale, clock.timeZone),
    detail: boardDetail(ride, words, clock),
    ...line,
    stops: passedOf(ride, words),
    ...(alert === undefined ? {} : { alert })
  };
};

export { isLegged, type LegPanel, type LegWords, legInstructionOf, legPanelOf, stopsText, walkInstructionOf };
