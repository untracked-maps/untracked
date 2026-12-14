import type { Mode } from '../../../domain/mode';
import type { Itinerary } from './itinerary';
import type { Trip } from './trip';

type Guidance = { readonly kind: 'ready' } | { readonly kind: 'guided'; readonly route: Itinerary; readonly arrival: Date };

type Guidable = {
  readonly trip: Trip;
  readonly mode: Mode;
  readonly route: Itinerary | undefined;
};

const GUIDED_MODES: readonly Mode[] = ['walk', 'bike', 'car'];

const guidable = ({ trip, mode }: Guidable, route: Itinerary): boolean =>
  trip.when === undefined &&
  trip.to.kind !== 'position' &&
  GUIDED_MODES.includes(mode) &&
  route.legs.every(({ rental }) => rental === undefined);

const guidedFrom = (route: Itinerary, started: Date): Guidance => ({
  kind: 'guided',
  route,
  arrival: new Date(started.getTime() + route.arrival.getTime() - route.departure.getTime())
});

const guidanceOf = (shown: Guidable, started: Date | undefined): { readonly guidance?: Guidance } => {
  const { route } = shown;
  if (route === undefined || !guidable(shown, route)) {
    return {};
  }
  return { guidance: started === undefined ? { kind: 'ready' } : guidedFrom(route, started) };
};

export { type Guidance, guidanceOf };
