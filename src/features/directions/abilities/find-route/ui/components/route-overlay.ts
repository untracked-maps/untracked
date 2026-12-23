import { whenOnline } from '#libraries/network/when-online';
import type { RouteLayers, RoutesOnMap } from './route-layers';

const loadRouteLayers = async (routes: RoutesOnMap): Promise<RouteLayers> =>
  (await whenOnline(() => import('./route-layers'))).routeLayers(routes);

export { loadRouteLayers };
