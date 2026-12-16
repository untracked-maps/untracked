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
  readonly at: Coordinates;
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

const ALERT_CAUSES = [
  'UNKNOWN_CAUSE',
  'OTHER_CAUSE',
  'TECHNICAL_PROBLEM',
  'STRIKE',
  'DEMONSTRATION',
  'ACCIDENT',
  'HOLIDAY',
  'WEATHER',
  'MAINTENANCE',
  'CONSTRUCTION',
  'POLICE_ACTIVITY',
  'MEDICAL_EMERGENCY'
] as const;

const ALERT_EFFECTS = [
  'NO_SERVICE',
  'REDUCED_SERVICE',
  'SIGNIFICANT_DELAYS',
  'DETOUR',
  'ADDITIONAL_SERVICE',
  'MODIFIED_SERVICE',
  'OTHER_EFFECT',
  'UNKNOWN_EFFECT',
  'STOP_MOVED',
  'NO_EFFECT',
  'ACCESSIBILITY_ISSUE'
] as const;

type AlertCause = (typeof ALERT_CAUSES)[number];

type AlertEffect = (typeof ALERT_EFFECTS)[number];

type Alert = {
  readonly cause: AlertCause;
  readonly effect: AlertEffect;
  readonly start?: Date;
  readonly end?: Date;
  readonly stop?: string;
};

type Access = { readonly code: string; readonly name?: string };

type Position = { readonly car: number; readonly cars: number };

type Ride = {
  readonly line: Line;
  readonly from: string;
  readonly to: string;
  readonly headsign: string;
  readonly departure: Date;
  readonly arrival: Date;
  readonly stops: readonly PassedStop[];
  readonly alerts?: readonly Alert[];
  readonly entrance?: Access;
  readonly exit?: Access;
  readonly board?: Position;
  readonly stays?: boolean;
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

type Plan = (from: Coordinates, to: Coordinates, mode: Mode, time: PlanQuery) => Observable<readonly Itinerary[]>;

const MILLISECONDS_PER_MINUTE = 60_000;

const minutesOf = ({ departure, arrival }: Itinerary): number =>
  Math.max(1, Math.round((arrival.getTime() - departure.getTime()) / MILLISECONDS_PER_MINUTE));

const firstDepartureOf = ({ legs }: Itinerary): Date | undefined =>
  legs.find(({ ride }) => ride !== undefined)?.ride?.departure;

export {
  type Alert,
  type AlertCause,
  type Fare,
  firstDepartureOf,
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
