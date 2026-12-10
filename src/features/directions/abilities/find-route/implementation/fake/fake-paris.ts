import type { Coordinates } from '../../domain/trip';

const PARIS = { west: 2.22, south: 48.81, east: 2.47, north: 48.91 };

const inParis = ({ longitude, latitude }: Coordinates): boolean =>
  longitude >= PARIS.west && longitude <= PARIS.east && latitude >= PARIS.south && latitude <= PARIS.north;

export { inParis };
