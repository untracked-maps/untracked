import type { Coordinates } from '../../domain/trip';
import { degreesEastOf, degreesNorthOf, metresBetween } from './fake-geometry';
import { inParis } from './fake-paris';
import { pickedAt, seedOf } from './fake-seed';

type FakeStation = {
  readonly name: string;
  readonly at: Coordinates;
  readonly renting: boolean;
  readonly vehicles: number;
  readonly electric: number;
  readonly docks: number;
};

const NAMES: readonly string[] = [
  'Square Durand',
  'Rue Martin',
  'Place des Lilas',
  'Rue Lemoine',
  'Quai Bernard',
  'Rue des Peupliers',
  'Place Carnot',
  'Rue Mercier'
];

const DIRECTIONS: readonly (readonly [east: number, north: number])[] = [
  [1, 1],
  [-1, 1],
  [-1, -1],
  [1, -1]
];

const FARTHEST_METRES = 800;
const RING_METRES = 110;
const VEHICLE_STEP = 3;
const DOCK_STEP = 5;
const MOST_VEHICLES = 9;
const MOST_DOCKS = 16;
const ONE_IN_SEVEN = 7;
const ELECTRIC_SHARE = 3;
const LAST = DIRECTIONS.length - 1;

const stationAt =
  (point: Coordinates, seed: number) =>
  ([east, north]: readonly [number, number], index: number): FakeStation => {
    const last = index === LAST;
    const ring = RING_METRES * (index + 1);
    const vehicles = Math.max(last ? 1 : 0, (seed + VEHICLE_STEP * index) % MOST_VEHICLES);
    return {
      name: pickedAt(NAMES, seed + index),
      at: {
        longitude: point.longitude + degreesEastOf(east * ring, point.latitude),
        latitude: point.latitude + degreesNorthOf(north * ring)
      },
      renting: last || (seed + index) % ONE_IN_SEVEN !== 0,
      vehicles,
      electric: (seed + index) % (Math.min(vehicles, ELECTRIC_SHARE) + 1),
      docks: Math.max(last ? 1 : 0, (seed * ONE_IN_SEVEN + DOCK_STEP * index) % MOST_DOCKS)
    };
  };

const stationsAround = (point: Coordinates): readonly FakeStation[] =>
  inParis(point) ? DIRECTIONS.map(stationAt(point, seedOf(point))) : [];

type Nearest = (stations: readonly FakeStation[], point: Coordinates) => FakeStation | undefined;

const nearest =
  (accepts: (station: FakeStation) => boolean) =>
  (stations: readonly FakeStation[], point: Coordinates): FakeStation | undefined =>
    stations
      .filter((station) => accepts(station) && Math.round(metresBetween(point, station.at)) <= FARTHEST_METRES)
      .toSorted((one, other) => metresBetween(point, one.at) - metresBetween(point, other.at))
      .at(0);

const startStation: Nearest = nearest(({ renting, vehicles }) => renting && vehicles > 0);

const endStation: Nearest = nearest(({ docks }) => docks > 0);

export { endStation, type FakeStation, startStation, stationsAround };
