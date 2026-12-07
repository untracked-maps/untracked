import type { Observable } from 'rxjs';
import type { Coordinates } from './trip';

const MODES = ['walk', 'bike', 'transit', 'car'] as const;

type Mode = (typeof MODES)[number];

type Leg = {
  readonly mode: Mode;
  readonly path: readonly [Coordinates, Coordinates, ...Coordinates[]];
};

type Itinerary = {
  readonly departure: Date;
  readonly arrival: Date;
  readonly distance: number;
  readonly legs: readonly [Leg, ...Leg[]];
};

type Plan = (from: Coordinates, to: Coordinates, mode: Mode, departure: Date) => Observable<Itinerary>;

export { type Itinerary, type Leg, MODES, type Mode, type Plan };
