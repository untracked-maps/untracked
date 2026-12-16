import type { Ride } from '../../domain/itinerary';

type Place = 'front' | 'middle' | 'back';

type StationWords = {
  readonly entrance: (code: string) => string;
  readonly exit: (code: string) => string;
  readonly exitNamed: (code: string, name: string) => string;
  readonly stay: () => string;
  readonly places: Readonly<Record<Place, () => string>>;
  readonly board: (where: string, car: number, cars: number) => string;
};

type Boarding = { readonly text: string; readonly car: number; readonly cars: number };

const THIRDS = 3;

const entranceText = (ride: Ride | undefined, words: StationWords): string =>
  ride?.entrance === undefined ? '' : words.entrance(ride.entrance.code);

const exitText = ({ exit, stays }: Ride, words: StationWords): string => {
  if (stays === true) {
    return words.stay();
  }
  if (exit === undefined) {
    return '';
  }
  return exit.name === undefined ? words.exit(exit.code) : words.exitNamed(exit.code, exit.name);
};

const placeOf = (car: number, cars: number): Place => {
  if (car * THIRDS <= cars) {
    return 'front';
  }
  return car * THIRDS > cars * 2 ? 'back' : 'middle';
};

const boardingOf = ({ board }: Ride, words: StationWords): Boarding | undefined =>
  board === undefined
    ? undefined
    : { text: words.board(words.places[placeOf(board.car, board.cars)](), board.car, board.cars), ...board };

export { type Boarding, boardingOf, entranceText, exitText, placeOf, type StationWords };
