import type { FakeCoordinates, FakePlace } from './fake-place';

const DIGITS = 5;

const ENTRANCE_LATITUDE_APART = 0.0007;
const ENTRANCE_LONGITUDE_APART = 0.001;

const rounded = ({ longitude, latitude }: FakeCoordinates): FakeCoordinates => ({
  longitude: Number(longitude.toFixed(DIGITS)),
  latitude: Number(latitude.toFixed(DIGITS))
});

const fakeEntrances = (kind: FakePlace['kind'], { longitude, latitude }: FakeCoordinates): Pick<FakePlace, 'entrances'> =>
  kind === 'park'
    ? {
        entrances: [
          { longitude, latitude: latitude + ENTRANCE_LATITUDE_APART },
          { longitude, latitude: latitude - ENTRANCE_LATITUDE_APART },
          { longitude: longitude + ENTRANCE_LONGITUDE_APART, latitude },
          { longitude: longitude - ENTRANCE_LONGITUDE_APART, latitude }
        ].map(rounded)
      }
    : {};

export { fakeEntrances };
