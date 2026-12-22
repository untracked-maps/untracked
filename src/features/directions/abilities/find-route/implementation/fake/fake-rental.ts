import { FAKE_BIKE_SHARE, type FakeBikeStation, fakeBikeStations } from '#libraries/fake-bike-stations/fake-bike-stations';
import type { Leg, Rental, RentalStation } from '../../domain/itinerary';
import type { Coordinates } from '../../domain/trip';
import { lengthAlong } from './fake-geometry';
import { endStation, startStation } from './fake-stations';
import { stepsAlong } from './fake-steps';

const rentalStationOf = ({ name, vehicles, electric, docks }: FakeBikeStation): RentalStation => ({
  name,
  vehiclesAvailable: vehicles,
  ...(electric === undefined ? {} : { electricAvailable: electric }),
  ...(docks === undefined ? {} : { docksAvailable: docks })
});

const ridden = (path: Leg['path'], rental: Rental): Leg => ({ mode: 'bike', path, rental, steps: stepsAlong(path) });

const walkAlong = (path: Leg['path']): Leg => ({ mode: 'walk', path, distance: Math.round(lengthAlong(path)) });

const rentalLegs = (
  from: Coordinates,
  to: Coordinates,
  stations: readonly FakeBikeStation[] = fakeBikeStations()
): readonly [Leg, ...Leg[]] | undefined => {
  const start = startStation(stations, from);
  const end = endStation(stations, to);
  return start === undefined || end === undefined
    ? undefined
    : [
        walkAlong([from, start.at]),
        ridden([start.at, { longitude: end.at.longitude, latitude: start.at.latitude }, end.at], {
          systemName: FAKE_BIKE_SHARE.name,
          url: FAKE_BIKE_SHARE.url,
          from: rentalStationOf(start),
          to: rentalStationOf(end)
        }),
        walkAlong([end.at, to])
      ];
};

export { rentalLegs };
