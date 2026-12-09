import type { Observable } from 'rxjs';
import type { Mode } from '../../../domain/mode';
import type { Coordinates } from './trip';

type PlanQuery = {
  readonly at: Date;
  readonly arriveBy: boolean;
  readonly via?: Coordinates;
  readonly cyclingSpeed?: number;
};

type Turn = 'depart' | 'left' | 'right';

type Step = {
  readonly turn: Turn;
  readonly distance: number;
};

type Leg = {
  readonly mode: Mode;
  readonly path: readonly [Coordinates, Coordinates, ...Coordinates[]];
  readonly steps?: readonly Step[];
};

type Stop = {
  readonly at: Coordinates;
  readonly after: number;
  readonly resumes: Date;
};

type Itinerary = {
  readonly departure: Date;
  readonly arrival: Date;
  readonly distance: number;
  readonly legs: readonly [Leg, ...Leg[]];
  readonly stop?: Stop;
};

type Itineraries = readonly [Itinerary, ...Itinerary[]];

type Plan = (from: Coordinates, to: Coordinates, mode: Mode, time: PlanQuery) => Observable<Itineraries>;

const MILLISECONDS_PER_MINUTE = 60_000;

const minutesOf = ({ departure, arrival }: Itinerary): number =>
  Math.max(1, Math.round((arrival.getTime() - departure.getTime()) / MILLISECONDS_PER_MINUTE));

export { type Itineraries, type Itinerary, type Leg, minutesOf, type Plan, type PlanQuery, type Step, type Turn };
