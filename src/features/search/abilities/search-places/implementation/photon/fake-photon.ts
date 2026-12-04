import { firstValueFrom } from 'rxjs';
import { kilometresBetween } from '../../../../domain/distance';
import type { Coordinates, LoadPlaces, Place } from '../../../../domain/place';
import { bearsEveryWord } from '../../domain/bearing';
import { osmTagOf } from './osm-kinds';
import type { FetchJson } from './photon-search';

const featureOf = ({ id, name, kind, address, coordinates }: Place): unknown => {
  const [key, value] = osmTagOf(kind);
  return {
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [coordinates.longitude, coordinates.latitude] },
    properties: Object.fromEntries([
      ['osm_type', 'N'],
      ['osm_id', id],
      ['osm_key', key],
      ['osm_value', value],
      ['name', name],
      ['housenumber', address.houseNumber],
      ['street', address.street],
      ['postcode', address.postalCode],
      ['city', address.addressLocality],
      ['countrycode', address.addressCountry]
    ])
  };
};

const nearestFirst =
  (near: Coordinates) =>
  (one: Place, other: Place): number =>
    kilometresBetween(near, one.coordinates) - kilometresBetween(near, other.coordinates);

const fakePhoton =
  (loadPlaces: LoadPlaces): FetchJson =>
  async (url: string): Promise<unknown> => {
    const asked = new URL(url).searchParams;
    const near = { longitude: Number(asked.get('lon')), latitude: Number(asked.get('lat')) };
    const places = await firstValueFrom(loadPlaces());
    return {
      type: 'FeatureCollection',
      features: places
        .filter(bearsEveryWord(String(asked.get('q'))))
        .toSorted(nearestFirst(near))
        .slice(0, Number(asked.get('limit')))
        .map(featureOf)
    };
  };

export { fakePhoton };
