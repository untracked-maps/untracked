import type { Directions } from '../../domain/find-route';
import type { Itinerary, Ride } from '../../domain/itinerary';
import { clockText } from './trip-time.presenter';

type DepartureWords = {
  readonly towards: (terminus: string) => string;
  readonly leavesIn: (minutes: number) => string;
  readonly leavesNow: () => string;
};

type DepartureRow = {
  readonly index: number;
  readonly time: string;
  readonly towards: string;
  readonly leaves: string;
  readonly chosen: boolean;
};

type Clock = { readonly locale: string; readonly timeZone: string; readonly now: Date };

const MINUTE = 60_000;

const firstRideOf = ({ legs }: Itinerary): Ride | undefined => legs.find(({ ride }) => ride !== undefined)?.ride;

const leavingText = (ride: Ride, timed: boolean, words: DepartureWords, now: Date): string => {
  if (timed) {
    return '';
  }
  const minutes = Math.round((ride.departure.getTime() - now.getTime()) / MINUTE);
  return minutes > 0 ? words.leavesIn(minutes) : words.leavesNow();
};

const departureRowsOf = (directions: Directions, words: DepartureWords, clock: Clock): readonly DepartureRow[] => {
  const chosen = directions.kind === 'routed' && directions.detail === true ? directions.routes.transit : undefined;
  if (directions.kind !== 'routed' || chosen === undefined) {
    return [];
  }
  const shownRide = firstRideOf(chosen);
  const departures = directions.proposals?.find(({ route }) => route === chosen)?.departures ?? [];
  const timed = directions.trip.when !== undefined;
  return departures.flatMap((route, index): readonly DepartureRow[] => {
    const ride = firstRideOf(route);
    return ride === undefined
      ? []
      : [
          {
            index,
            time: clockText(ride.departure, clock.locale, clock.timeZone),
            towards: ride.headsign === shownRide?.headsign ? '' : words.towards(ride.headsign),
            leaves: leavingText(ride, timed, words, clock.now),
            chosen: route === chosen
          }
        ];
  });
};

export { type DepartureWords, departureRowsOf };
