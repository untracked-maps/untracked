import type { RouteLayers, RoutesOnMap } from './route-layers';

const loadRouteLayers = async (routes: RoutesOnMap): Promise<RouteLayers> =>
  (await import('./route-layers')).routeLayers(routes);

export { loadRouteLayers };
