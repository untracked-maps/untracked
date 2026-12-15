import type { Mode } from '../../../domain/mode';
import type { Itinerary } from './itinerary';
import { manoeuvresOf } from './manoeuvres';
import type { Trip } from './trip';

type Guidance =
  | { readonly kind: 'ready' }
  | { readonly kind: 'guided'; readonly route: Itinerary; readonly arrival: Date; readonly current: number };

type Started = { readonly at: Date; readonly asked: number };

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

const guidedFrom = (route: Itinerary, trip: Trip, { at, asked }: Started): Guidance => ({
  kind: 'guided',
  route,
  arrival: new Date(at.getTime() + route.arrival.getTime() - route.departure.getTime()),
  current: Math.min(Math.max(asked, 0), manoeuvresOf(route, trip).length - 1)
});

const guidanceOf = (shown: Guidable, started: Started | undefined): { readonly guidance?: Guidance } => {
  const { route } = shown;
  if (route === undefined || !guidable(shown, route)) {
    return {};
  }
  return { guidance: started === undefined ? { kind: 'ready' } : guidedFrom(route, shown.trip, started) };
};

export { type Guidance, guidanceOf, type Started };
