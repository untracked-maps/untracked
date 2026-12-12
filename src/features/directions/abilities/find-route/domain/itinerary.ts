import type { Observable } from 'rxjs';
import type { Mode } from '../../../domain/mode';
import type { Coordinates } from './trip';

type PlanQuery = {
  readonly at: Date;
  readonly arriveBy: boolean;
  readonly via?: Coordinates;
  readonly cyclingSpeed?: number;
  readonly rental?: boolean;
  readonly transitModes?: readonly LineKind[];
};

type Turn = 'depart' | 'left' | 'right';

type Step = {
  readonly turn: Turn;
  readonly distance: number;
};

type RentalStation = {
  readonly name: string;
  readonly vehiclesAvailable: number;
  readonly electricAvailable?: number;
  readonly docksAvailable?: number;
};

type Rental = {
  readonly systemName: string;
  readonly url: string;
  readonly from: RentalStation;
  readonly to: RentalStation;
};

type LineKind = 'subway' | 'rail' | 'tram' | 'bus';

type Line = {
  readonly kind: LineKind;
  readonly name: string;
  readonly color: string;
  readonly textColor: string;
};

type PassedStop = {
  readonly name: string;
  readonly arrival: Date;
};

type Ride = {
  readonly line: Line;
  readonly from: string;
  readonly to: string;
  readonly headsign: string;
  readonly departure: Date;
  readonly arrival: Date;
  readonly stops: readonly PassedStop[];
};

type Leg = {
  readonly mode: Mode;
  readonly path: readonly [Coordinates, Coordinates, ...Coordinates[]];
  readonly steps?: readonly Step[];
  readonly duration?: number;
  readonly distance?: number;
  readonly rental?: Rental;
  readonly ride?: Ride;
};

type Stop = {
  readonly at: Coordinates;
  readonly after: number;
  readonly resumes: Date;
};

type TrafficLevel = 'light' | 'moderate' | 'heavy' | 'severe';

type Traffic = { readonly kind: 'usual'; readonly level: TrafficLevel; readonly hour: Date } | { readonly kind: 'free-flow' };

type Fare = { readonly amount: number; readonly currency: string };

type Itinerary = {
  readonly departure: Date;
  readonly arrival: Date;
  readonly distance: number;
  readonly legs: readonly [Leg, ...Leg[]];
  readonly stop?: Stop;
  readonly traffic?: Traffic;
  readonly fare?: Fare;
};

type Itineraries = readonly [Itinerary, ...Itinerary[]];

type Plan = (from: Coordinates, to: Coordinates, mode: Mode, time: PlanQuery) => Observable<Itineraries>;

const MILLISECONDS_PER_MINUTE = 60_000;

const minutesOf = ({ departure, arrival }: Itinerary): number =>
  Math.max(1, Math.round((arrival.getTime() - departure.getTime()) / MILLISECONDS_PER_MINUTE));

export {
  type Fare,
  type Itineraries,
  type Itinerary,
  type Leg,
  type Line,
  type LineKind,
  minutesOf,
  type PassedStop,
  type Plan,
  type PlanQuery,
  type Rental,
  type RentalStation,
  type Ride,
  type Step,
  type Traffic,
  type TrafficLevel,
  type Turn
};
