import type { FakeBikeStation } from '#libraries/fake-bike-stations/fake-bike-stations';
import type { Coordinates } from '../../domain/trip';
import { metresBetween } from './fake-geometry';

const FARTHEST_METRES = 800;

type Nearest = (stations: readonly FakeBikeStation[], point: Coordinates) => FakeBikeStation | undefined;

const nearest =
  (accepts: (station: FakeBikeStation) => boolean): Nearest =>
  (stations, point): FakeBikeStation | undefined =>
    stations
      .filter((station) => accepts(station) && Math.round(metresBetween(point, station.at)) <= FARTHEST_METRES)
      .toSorted((one, other) => metresBetween(point, one.at) - metresBetween(point, other.at))
      .at(0);

const startStation: Nearest = nearest(({ renting, vehicles }) => renting && vehicles > 0);

const endStation: Nearest = nearest(({ renting, docks = 0 }) => renting && docks > 0);

export { endStation, startStation };
