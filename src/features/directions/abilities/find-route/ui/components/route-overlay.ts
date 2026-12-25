import { whenOnline } from '#libraries/network/when-online';
import type { RouteLayers, RoutePalette, RoutesOnMap } from './route-layers';

const NONE: RouteLayers = { sources: {}, layers: [] };

const loadRouteLayers = async ([routes, palette]: readonly [RoutesOnMap | undefined, RoutePalette]): Promise<RouteLayers> =>
  routes === undefined ? NONE : (await whenOnline(() => import('./route-layers'))).routeLayers(routes, palette);

export { loadRouteLayers };
