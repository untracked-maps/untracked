import { type DurationWords, durationIn } from '../../../../ui/components/duration.presenter';
import type { Directions } from '../../domain/find-route';
import type { Itinerary, Leg, Ride } from '../../domain/itinerary';
import type { Trip } from '../../domain/trip';
import { lengthText, nameOf } from './directions.presenter';
import { type Badge, type BadgeWords, badgeOf } from './line-badges.presenter';
import { type Boarding, boardingOf, entranceText, exitText, type StationWords } from './station-advice.presenter';
import { type AlertLine, type AlertWords, alertLinesOf, closedStopsOf } from './transit-alerts.presenter';
import { clockText } from './trip-time.presenter';

type StepWords = DurationWords &
  BadgeWords & {
    readonly alerts: AlertWords;
    readonly stations: StationWords;
    readonly closed: () => string;
    readonly walkTo: (place: string) => string;
    readonly transferTo: (place: string) => string;
    readonly walked: (duration: string, distance: string) => string;
    readonly ride: (line: string, terminus: string, station: string) => string;
    readonly stops: (count: number, duration: string) => string;
    readonly alight: (station: string) => string;
    readonly stopAt: (stop: string) => string;
    readonly resumesAt: (time: string) => string;
    readonly arrivalAt: (destination: string) => string;
    readonly position: () => string;
  };

type PassedStop = { readonly name: string; readonly time: string; readonly closed: string };

type TransitStep =
  | {
      readonly kind: 'walk';
      readonly text: string;
      readonly detail: string;
      readonly advice: string;
      readonly leg: number;
      readonly framed: boolean;
    }
  | {
      readonly kind: 'ride';
      readonly leg: number;
      readonly framed: boolean;
      readonly badge: Badge;
      readonly text: string;
      readonly time: string;
      readonly stops: string;
      readonly passed: readonly PassedStop[];
      readonly alerts: readonly AlertLine[];
      readonly more: string;
      readonly first: boolean;
      readonly boarding?: Boarding;
    }
  | { readonly kind: 'alight'; readonly text: string; readonly time: string; readonly advice: string }
  | { readonly kind: 'stop'; readonly text: string; readonly detail: string }
  | { readonly kind: 'arrival'; readonly text: string; readonly time: string };

type Clock = { readonly locale: string; readonly timeZone: string };

type Reading = {
  readonly route: Itinerary;
  readonly trip: Trip;
  readonly words: StepWords;
  readonly clock: Clock;
  readonly step: number | undefined;
};

const SECONDS_PER_MINUTE = 60;
const MILLISECONDS_PER_MINUTE = 60_000;
const SHORTEST_WALK = 30;

const hourOf = (at: Date, { locale, timeZone }: Clock): string => clockText(at, locale, timeZone);

const walkedText = ({ duration, distance }: Leg, { words, clock }: Reading): string => {
  const minutes = duration === undefined ? '' : durationIn(Math.max(1, Math.round(duration / SECONDS_PER_MINUTE)), words);
  const metres = distance === undefined ? '' : lengthText(distance, clock.locale);
  return minutes === '' || metres === '' ? `${minutes}${metres}` : words.walked(minutes, metres);
};

const placeAfter = (index: number, { route, trip, words }: Reading): string => {
  const next = route.legs[index + 1]?.ride;
  if (next !== undefined) {
    return next.from;
  }
  return route.stop?.after === index + 1 && trip.via !== undefined
    ? nameOf(trip.via, words.position())
    : nameOf(trip.to, words.position());
};

const walkStep = (leg: Leg, index: number, reading: Reading): readonly TransitStep[] => {
  if (leg.duration !== undefined && leg.duration < SHORTEST_WALK) {
    return [];
  }
  const { route, words } = reading;
  const before = route.legs[index - 1]?.ride;
  const after = route.legs[index + 1]?.ride;
  const text =
    before !== undefined && after !== undefined ? words.transferTo(after.from) : words.walkTo(placeAfter(index, reading));
  const advice = entranceText(after, words.stations);
  return [{ kind: 'walk', text, detail: walkedText(leg, reading), advice, leg: index, framed: reading.step === index }];
};

const ALERTS_SHOWN = 2;

const passedOf = (ride: Ride, { words, clock }: Reading): readonly PassedStop[] => {
  const closed = closedStopsOf(ride);
  return ride.stops.map(({ name, arrival }) => ({
    name,
    time: hourOf(arrival, clock),
    closed: closed.has(name) ? words.closed() : ''
  }));
};

const rideSteps = (ride: Ride, index: number, first: boolean, reading: Reading): readonly TransitStep[] => {
  const { words, clock, step } = reading;
  const badge = badgeOf(ride, words);
  const alerts = alertLinesOf(ride, words.alerts, clock);
  const hidden = alerts.length - ALERTS_SHOWN;
  const boarding = boardingOf(ride, words.stations);
  const minutes = Math.max(1, Math.round((ride.arrival.getTime() - ride.departure.getTime()) / MILLISECONDS_PER_MINUTE));
  return [
    {
      kind: 'ride',
      leg: index,
      framed: step === index,
      badge,
      text: words.ride(badge.spoken, ride.headsign, ride.from),
      time: hourOf(ride.departure, clock),
      stops: words.stops(ride.stops.length + 1, durationIn(minutes, words)),
      passed: passedOf(ride, reading),
      alerts,
      more: hidden > 0 ? words.alerts.more(hidden) : '',
      first,
      ...(boarding === undefined ? {} : { boarding })
    },
    { kind: 'alight', text: words.alight(ride.to), time: hourOf(ride.arrival, clock), advice: exitText(ride, words.stations) }
  ];
};

const stopSteps = (index: number, { route, trip, words, clock }: Reading): readonly TransitStep[] =>
  route.stop?.after === index && trip.via !== undefined
    ? [
        {
          kind: 'stop',
          text: words.stopAt(nameOf(trip.via, words.position())),
          detail: words.resumesAt(hourOf(route.stop.resumes, clock))
        }
      ]
    : [];

const legSteps =
  (reading: Reading) =>
  (leg: Leg, index: number): readonly TransitStep[] => {
    const firstRide = reading.route.legs.findIndex(({ ride }) => ride !== undefined) === index;
    const steps = leg.ride === undefined ? walkStep(leg, index, reading) : rideSteps(leg.ride, index, firstRide, reading);
    return [...stopSteps(index, reading), ...steps];
  };

const transitStepsOf = (directions: Directions, words: StepWords, clock: Clock): readonly TransitStep[] => {
  const route = directions.kind === 'routed' && directions.detail === true ? directions.routes.transit : undefined;
  if (directions.kind !== 'routed' || route === undefined) {
    return [];
  }
  const reading: Reading = { route, trip: directions.trip, words, clock, step: directions.step };
  return [
    ...route.legs.flatMap(legSteps(reading)),
    { kind: 'arrival', text: words.arrivalAt(nameOf(directions.trip.to, words.position())), time: hourOf(route.arrival, clock) }
  ];
};

export { type StepWords, transitStepsOf };
