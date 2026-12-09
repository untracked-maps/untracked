import type { Leg, RentalStation } from '../../domain/itinerary';
import type { Coordinates } from '../../domain/trip';
import { endStation, type FakeStation, startStation, stationsAround } from './fake-stations';

type Around = (point: Coordinates) => readonly FakeStation[];

const SYSTEM_NAME = 'Vélib’';
const SITE = 'https://www.velib-metropole.fr/';

const rentalStationOf = ({ name, vehicles, electric, docks }: FakeStation): RentalStation => ({
  name,
  vehiclesAvailable: vehicles,
  electricAvailable: electric,
  docksAvailable: docks
});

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
        { mode: 'walk', path: [from, start.at] },
        {
          mode: 'bike',
          path: [start.at, { longitude: end.at.longitude, latitude: start.at.latitude }, end.at],
          rental: { systemName: SYSTEM_NAME, url: SITE, from: rentalStationOf(start), to: rentalStationOf(end) }
        },
        { mode: 'walk', path: [end.at, to] }
      ];
};

export { rentalLegs };
