import type { Mode } from '../../../domain/mode';
import type { Guiding, Rerouting } from './guiding';
import type { Itinerary } from './itinerary';
import { manoeuvresOf } from './manoeuvres';
import type { Coordinates, Trip } from './trip';

type Guidance =
  | { readonly kind: 'ready' }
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
};

const GUIDED_MODES: readonly Mode[] = ['walk', 'bike', 'car'];

const guidable = ({ trip, mode }: Omit<Guidable, 'route'>, route: Itinerary): boolean =>
  trip.when === undefined &&
  trip.to.kind !== 'position' &&
  GUIDED_MODES.includes(mode) &&
  route.legs.every(({ rental }) => rental === undefined);

const guidedFrom = ({ route, at, asked, ...deviation }: Guiding, trip: Trip): Guidance => ({
  kind: 'guided',
  route,
  arrival: new Date(at.getTime() + route.arrival.getTime() - route.departure.getTime()),
  current: asked,
  arrived: asked === manoeuvresOf(route, trip).length,
  ...deviation
});

const guidanceOf = (shown: Guidable, guiding: Guiding | undefined): { readonly guidance?: Guidance } => {
  const { route } = shown;
  if (route === undefined || !guidable(shown, route)) {
    return {};
  }
  return { guidance: guiding === undefined ? { kind: 'ready' } : guidedFrom(guiding, shown.trip) };
};

export { type Guidance, guidable, guidanceOf };
