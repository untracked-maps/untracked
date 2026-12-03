import type { Coordinates } from '../../../../domain/place';
import type { MapLink } from '../../domain/map-link';

const COORDINATES = /^(?<latitude>-?\d+(?:\.\d+)?), *(?<longitude>-?\d+(?:\.\d+)?)$/u;

const MOST_LATITUDE = 90;

const MOST_LONGITUDE = 180;

type Groups = Readonly<Partial<Record<string, string>>>;

const coordinatesOf = (latitude: number, longitude: number): Coordinates | undefined =>
  Math.abs(latitude) <= MOST_LATITUDE && Math.abs(longitude) <= MOST_LONGITUDE ? { latitude, longitude } : undefined;

const groupedCoordinates = (groups: Groups | undefined): Coordinates | undefined =>
  groups === undefined ? undefined : coordinatesOf(Number(groups['latitude']), Number(groups['longitude']));

const coordinatesIn = (text: string | null): Groups | undefined =>
  text === null ? undefined : COORDINATES.exec(text.trim())?.groups;

const pointOf = (at: Coordinates | undefined, name?: string): MapLink | undefined => {
  if (at === undefined) {
    return undefined;
  }
  return name === undefined ? { kind: 'point', at } : { kind: 'point', at, name };
};

const namedLink = (name: string | undefined): MapLink | undefined =>
  name === undefined || name.trim() === '' ? undefined : { kind: 'name', name: name.trim() };

export { coordinatesIn, coordinatesOf, groupedCoordinates, namedLink, pointOf };
