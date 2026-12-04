import { defer, map, type Observable } from 'rxjs';
import type { Found } from '../../../../domain/found';
import type { Coordinates, PostalAddress } from '../../../../domain/place';
import type { SearchOnline } from '../../domain/online-answers';
import { kindTagged } from './osm-kinds';

type FetchJson = (url: string) => Promise<unknown>;

type Photon = {
  readonly origin: string;
  readonly language: string;
  readonly fetchJson: FetchJson;
};

type Fields = Readonly<Record<string, unknown>>;

const MOST_RESULTS = 7;

const isFields = (value: unknown): value is Fields => typeof value === 'object' && value !== null;

const textOf = (value: unknown): string | undefined => (typeof value === 'string' && value !== '' ? value : undefined);

const coordinatesOf = (geometry: unknown): Coordinates | undefined => {
  const position = isFields(geometry) && geometry['type'] === 'Point' ? geometry['coordinates'] : undefined;
  return Array.isArray(position) && typeof position[0] === 'number' && typeof position[1] === 'number'
    ? { longitude: position[0], latitude: position[1] }
    : undefined;
};

const addressOf = (properties: Fields): PostalAddress => {
  const houseNumber = textOf(properties['housenumber']);
  const street = textOf(properties['street']);
  return {
    ...(houseNumber === undefined ? {} : { houseNumber }),
    ...(street === undefined ? {} : { street }),
    postalCode: textOf(properties['postcode']) ?? '',
    addressLocality: textOf(properties['city']) ?? '',
    addressCountry: (textOf(properties['countrycode']) ?? '').toUpperCase()
  };
};

const foundOf = (properties: Fields, coordinates: Coordinates): Found | undefined => {
  const id = `${String(properties['osm_type'])}${String(properties['osm_id'])}`;
  const key = String(properties['osm_key']);
  const name = textOf(properties['name']);
  const address = addressOf(properties);
  const kind = kindTagged(key, String(properties['osm_value']));
  if (name !== undefined && kind !== undefined) {
    return { id, name, kind, address, coordinates, fame: 0 };
  }
  if (name !== undefined) {
    return key === 'highway' ? { id, name, kind: 'street', address, coordinates } : undefined;
  }
  return address.houseNumber === undefined || address.street === undefined
    ? undefined
    : { id, name: `${address.houseNumber} ${address.street}`, kind: 'address', address, coordinates };
};

const featureFound = (feature: unknown): readonly Found[] => {
  const properties = isFields(feature) ? feature['properties'] : undefined;
  const coordinates = isFields(feature) ? coordinatesOf(feature['geometry']) : undefined;
  const found = isFields(properties) && coordinates !== undefined ? foundOf(properties, coordinates) : undefined;
  return found === undefined ? [] : [found];
};

const foundIn = (answer: unknown): readonly Found[] => {
  if (!(isFields(answer) && answer['type'] === 'FeatureCollection' && Array.isArray(answer['features']))) {
    throw new Error('The online search answered something else than a FeatureCollection.');
  }
  return answer['features'].flatMap(featureFound);
};

const photonSearch =
  ({ origin, language, fetchJson }: Photon): SearchOnline =>
  (query: string, near: Coordinates): Observable<readonly Found[]> => {
    const url = new URL('/api', origin);
    url.search = new URLSearchParams({
      q: query,
      lat: String(near.latitude),
      lon: String(near.longitude),
      limit: String(MOST_RESULTS),
      lang: language
    }).toString();
    return defer(async () => fetchJson(url.href)).pipe(map(foundIn));
  };

export { type FetchJson, photonSearch };
