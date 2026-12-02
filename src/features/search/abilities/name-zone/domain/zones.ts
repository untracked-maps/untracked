import type { KnownOutline } from '../../../domain/outline';
import type { Coordinates, Place } from '../../../domain/place';
import type { Bounds, Zone } from '../../../domain/zone';

const WIDENING = 1.05;

const LEAST_KILOMETRES = 1.5;

const KILOMETRES_PER_DEGREE = 111.32;

const STATION_HALF_HEIGHT = 0.009;

const STATION_HALF_WIDTH = 0.0135;

const HALF = 2;

const DEGREES_PER_HALF_TURN = 180;

const RADIANS_PER_DEGREE = Math.PI / DEGREES_PER_HALF_TURN;

const boundsOf = (outline: readonly Coordinates[]): Bounds => {
  const longitudes = outline.map(({ longitude }) => longitude);
  const latitudes = outline.map(({ latitude }) => latitude);
  return {
    west: Math.min(...longitudes),
    south: Math.min(...latitudes),
    east: Math.max(...longitudes),
    north: Math.max(...latitudes)
  };
};

const halfOf = (span: number, leastDegrees: number): number => Math.max(span * WIDENING, leastDegrees) / HALF;

const aroundOf = (center: Coordinates, halfWidth: number, halfHeight: number): Bounds => ({
  west: center.longitude - halfWidth,
  south: center.latitude - halfHeight,
  east: center.longitude + halfWidth,
  north: center.latitude + halfHeight
});

const districtZoneOf = ({ name, postalCode, outline }: KnownOutline): readonly Zone[] => {
  if (outline.length === 0) {
    return [];
  }
  const { west, south, east, north } = boundsOf(outline);
  const center = { longitude: (west + east) / HALF, latitude: (south + north) / HALF };
  const leastHeight = LEAST_KILOMETRES / KILOMETRES_PER_DEGREE;
  const leastWidth = leastHeight / Math.cos(center.latitude * RADIANS_PER_DEGREE);
  return [
    {
      name,
      postcode: postalCode,
      center,
      bounds: aroundOf(center, halfOf(east - west, leastWidth), halfOf(north - south, leastHeight))
    }
  ];
};

const stationZoneOf = ({ name, coordinates }: Place): Zone => ({
  name,
  center: coordinates,
  bounds: aroundOf(coordinates, STATION_HALF_WIDTH, STATION_HALF_HEIGHT)
});

const zonesOf = (places: readonly Place[], outlines: readonly KnownOutline[]): readonly Zone[] => [
  ...outlines.flatMap(districtZoneOf),
  ...places.filter(({ kind }) => kind === 'station').map(stationZoneOf)
];

export { zonesOf };
