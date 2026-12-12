import type { Directions } from '../../domain/find-route';
import type { Itinerary } from '../../domain/itinerary';
import type { Label } from '../../domain/transit-proposals';
import type { Trip } from '../../domain/trip';
import { durationText, lengthText, type Words } from './directions.presenter';
import { priceText } from './fare.presenter';
import { clockText } from './trip-time.presenter';

type Summary = {
  readonly duration: string;
  readonly arrival: string;
  readonly fastest: boolean;
  readonly label: Label | undefined;
  readonly price: string;
};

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
        fastest: directions.fastest,
        label: directions.proposals?.find((proposal) => proposal.route === route)?.label,
        price: priceText(route.fare, locale)
      };
};

export { summaryOf };
