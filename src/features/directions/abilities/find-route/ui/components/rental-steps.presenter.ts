import type { Directions } from '../../domain/find-route';
import type { Leg, Rental, RentalStation } from '../../domain/itinerary';

type RentalWords = {
  readonly walkToStation: (station: string, minutes: number) => string;
  readonly ride: (service: string, start: string, end: string, minutes: number) => string;
  readonly walkToEnd: (minutes: number) => string;
  readonly bikes: (count: number) => string;
  readonly electric: (count: number) => string;
  readonly docks: (count: number) => string;
  readonly open: (service: string) => string;
  readonly note: () => string;
  readonly bikesOnlyNote: () => string;
  readonly docksUnknown: () => string;
};

type RentalView = {
  readonly lines: readonly [string, string, string];
  readonly open: string;
  readonly url: string;
  readonly notes: readonly [string, ...string[]];
};

type Timed = Leg & { readonly duration: number };

type Parts = { readonly walk: Timed; readonly ride: Timed; readonly rental: Rental; readonly last: Timed };

const SECONDS_PER_MINUTE = 60;
const PART = ' · ';

const timed = (leg: Leg | undefined): leg is Timed => leg?.duration !== undefined;

const minutesOf = ({ duration }: Timed): number => Math.max(1, Math.round(duration / SECONDS_PER_MINUTE));

const bikesAt = ({ vehiclesAvailable, electricAvailable }: RentalStation, words: RentalWords): string =>
  electricAvailable === undefined
    ? words.bikes(vehiclesAvailable)
    : `${words.bikes(vehiclesAvailable)}${words.electric(electricAvailable)}`;

const docksAt = ({ docksAvailable }: RentalStation, words: RentalWords): string =>
  docksAvailable === undefined ? '' : `${PART}${words.docks(docksAvailable)}`;

const viewOf = ({ walk, ride, rental, last }: Parts, words: RentalWords): RentalView => ({
  lines: [
    `${words.walkToStation(rental.from.name, minutesOf(walk))}${PART}${bikesAt(rental.from, words)}`,
    `${words.ride(rental.systemName, rental.from.name, rental.to.name, minutesOf(ride))}${docksAt(rental.to, words)}`,
    words.walkToEnd(minutesOf(last))
  ],
  open: words.open(rental.systemName),
  url: rental.url,
  notes: rental.to.docksAvailable === undefined ? [words.docksUnknown(), words.bikesOnlyNote()] : [words.note()]
});

const rentalOf = (directions: Directions, words: RentalWords): RentalView | undefined => {
  const route = directions.kind === 'routed' ? directions.routes[directions.mode] : undefined;
  const [walk, ride, last] = route?.legs ?? [];
  return timed(walk) && timed(ride) && timed(last) && ride.rental !== undefined
    ? viewOf({ walk, ride, rental: ride.rental, last }, words)
    : undefined;
};

export { type RentalView, type RentalWords, rentalOf };
