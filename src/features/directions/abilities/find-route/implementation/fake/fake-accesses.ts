import type { LineKind, Ride } from '../../domain/itinerary';
import { pickedAt } from './fake-seed';
import STOP_NAMES from './transit-stations.json' with { type: 'json' };

type Advice = Pick<Ride, 'entrance' | 'exit' | 'board'>;

const SUBWAY_CARS = 5;
const RAIL_CARS = 8;

const CARS: ReadonlyMap<LineKind, number> = new Map([
  ['subway', SUBWAY_CARS],
  ['rail', RAIL_CARS]
]);

const ENTRANCES = 4;
const EXITS = 6;
const STREETS_APART = 7;

const accessesOf = (kind: LineKind, seed: number): Advice => {
  const cars = CARS.get(kind);
  return cars === undefined
    ? {}
    : {
        entrance: { code: String(1 + (seed % ENTRANCES)) },
        exit: { code: String(1 + (seed % EXITS)), name: pickedAt(STOP_NAMES, seed + STREETS_APART) },
        board: { car: 1 + (seed % cars), cars }
      };
};

export { accessesOf };
