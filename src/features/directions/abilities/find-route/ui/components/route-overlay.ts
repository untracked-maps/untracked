import type { Itinerary } from '../../domain/itinerary';
import type { RouteLayers } from './route-layers';

const loadRouteLayers = async (route: Itinerary): Promise<RouteLayers> => (await import('./route-layers')).routeLayers(route);

export { loadRouteLayers };
