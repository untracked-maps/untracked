import type { Leg, Rental, RentalStation } from '../../domain/itinerary';
import type { Coordinates } from '../../domain/trip';
import { lengthAlong } from './fake-geometry';
import { endStation, type FakeStation, startStation, stationsAround } from './fake-stations';
import { stepsAlong } from './fake-steps';

type Around = (point: Coordinates) => readonly FakeStation[];

const SYSTEM_NAME = 'Vélib’';
const SITE = 'https://www.velib-metropole.fr/';

const rentalStationOf = ({ name, vehicles, electric, docks }: FakeStation): RentalStation => ({
  name,
  vehiclesAvailable: vehicles,
  electricAvailable: electric,
  docksAvailable: docks
});

const ridden = (path: Leg['path'], rental: Rental): Leg => ({ mode: 'bike', path, rental, steps: stepsAlong(path) });

const walkAlong = (path: Leg['path']): Leg => ({ mode: 'walk', path, distance: Math.round(lengthAlong(path)) });

const rentalLegs = (
  from: Coordinates,
  to: Coordinates,
  around: Around = stationsAround
): readonly [Leg, ...Leg[]] | undefined => {
  const start = startStation(around(from), from);
  const end = endStation(around(to), to);
  return start === undefined || end === undefined
    ? undefined
    : [
        walkAlong([from, start.at]),
        ridden([start.at, { longitude: end.at.longitude, latitude: start.at.latitude }, end.at], {
          systemName: SYSTEM_NAME,
          url: SITE,
          from: rentalStationOf(start),
          to: rentalStationOf(end)
        }),
        walkAlong([end.at, to])
      ];
};

export { rentalLegs };
