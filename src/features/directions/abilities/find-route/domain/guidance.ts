import type { Mode } from '../../../domain/mode';
import type { Guiding, Missed, Rerouting } from './guiding';
import { firstDepartureOf, type Itinerary } from './itinerary';
import { manoeuvresOf } from './manoeuvres';
import type { Coordinates, Trip } from './trip';

type Guidance =
  | { readonly kind: 'ready' }
  | { readonly kind: 'missed' }
  | {
      readonly kind: 'guided';
      readonly route: Itinerary;
      readonly arrival: Date;
      readonly current: number;
      readonly arrived: boolean;
      readonly off?: Coordinates;
      readonly rerouting?: Rerouting;
    };

type Guidable = {
  readonly trip: Trip;
  readonly mode: Mode;
  readonly route: Itinerary | undefined;
  readonly detail?: true;
};

const GUIDED_MODES: readonly Mode[] = ['walk', 'bike', 'car', 'transit'];

const guidable = ({ trip, mode, detail }: Omit<Guidable, 'route'>, route: Itinerary): boolean =>
  trip.when === undefined &&
  trip.to.kind !== 'position' &&
  GUIDED_MODES.includes(mode) &&
  (mode !== 'transit' || detail === true) &&
  route.legs.every(({ rental }) => rental === undefined);

const arrivalOf = (route: Itinerary, at: Date): Date =>
  firstDepartureOf(route) === undefined
    ? new Date(at.getTime() + route.arrival.getTime() - route.departure.getTime())
    : route.arrival;

const guidedFrom = ({ route, at, asked, ...deviation }: Guiding, trip: Trip): Guidance => ({
  kind: 'guided',
  route,
  arrival: arrivalOf(route, at),
  current: asked,
  arrived: asked === manoeuvresOf(route, trip).length,
  ...deviation
});

const missedOn = (route: Itinerary, { missed }: Missed): Guidance => ({
  kind: firstDepartureOf(route)?.getTime() === missed.getTime() ? 'missed' : 'ready'
});

const startedFrom = (route: Itinerary, guiding: Guiding | Missed | undefined, trip: Trip): Guidance => {
  if (guiding === undefined) {
    return { kind: 'ready' };
  }
  return 'missed' in guiding ? missedOn(route, guiding) : guidedFrom(guiding, trip);
};

const guidanceOf = (shown: Guidable, guiding: Guiding | Missed | undefined): { readonly guidance?: Guidance } => {
  const { route } = shown;
  if (route === undefined || !guidable(shown, route)) {
    return {};
  }
  return { guidance: startedFrom(route, guiding, shown.trip) };
};

export { type Guidance, guidable, guidanceOf };
