import type { BikeLanesDrawn, BikeLanesLayers } from './bike-lanes-style';

const loadBikeLanesLayers = async (drawn: BikeLanesDrawn): Promise<BikeLanesLayers> =>
  (await import('./bike-lanes-style')).bikeLanesLayers(drawn);

export { loadBikeLanesLayers };
