import { whenOnline } from '#libraries/network/when-online';
import type { BikeLanesDrawn, BikeLanesLayers } from './bike-lanes-style';

const loadBikeLanesLayers = async (drawn: BikeLanesDrawn): Promise<BikeLanesLayers> =>
  (await whenOnline(() => import('./bike-lanes-style'))).bikeLanesLayers(drawn);

export { loadBikeLanesLayers };
