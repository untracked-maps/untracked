import { firstValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Place, PlaceKind } from '../../../../domain/place';
import { prerenderedPlacesIn } from './prerendered-places-in-area';

const placeAt = (id: string, longitude: number, latitude: number, kind: PlaceKind = 'bakery'): Place => ({
  id,
  name: id,
  kind,
  address: { postalCode: '75001', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude, latitude },
  fame: 0
});

const BBOX = { west: 2.3, south: 48.8, east: 2.4, north: 48.9 };

const idsIn = async (places: readonly Place[], limit = 25): Promise<readonly string[]> =>
  (await firstValueFrom(prerenderedPlacesIn(() => of(places))({ bbox: BBOX, category: 'bakeries', limit }))).map(
    ({ id }) => id
  );

describe('places of a category in an area, read from the places file', () => {
  it('are those of the category', async () => {
    expect(await idsIn([placeAt('pharmacy', 2.35, 48.85, 'pharmacy'), placeAt('bakery', 2.35, 48.85)])).toEqual(['bakery']);
  });

  it('include the edges of the area', async () => {
    expect(await idsIn([placeAt('south-west', 2.3, 48.8), placeAt('north-east', 2.4, 48.9)])).toEqual([
      'south-west',
      'north-east'
    ]);
  });

  it('leave out a place west of the area', async () => {
    expect(await idsIn([placeAt('west', 2.299, 48.85)])).toEqual([]);
  });

  it('leave out a place east of the area', async () => {
    expect(await idsIn([placeAt('east', 2.401, 48.85)])).toEqual([]);
  });

  it('leave out a place south of the area', async () => {
    expect(await idsIn([placeAt('south', 2.35, 48.799)])).toEqual([]);
  });

  it('leave out a place north of the area', async () => {
    expect(await idsIn([placeAt('north', 2.35, 48.901)])).toEqual([]);
  });

  it('keep the nearest to the centre of the area, east and west', async () => {
    expect(await idsIn([placeAt('west', 2.31, 48.85), placeAt('east', 2.36, 48.85)], 1)).toEqual(['east']);
  });

  it('keep the nearest to the centre of the area, north and south', async () => {
    expect(await idsIn([placeAt('south', 2.35, 48.81), placeAt('north', 2.35, 48.86)], 1)).toEqual(['north']);
  });

  it('keep the nearest to the centre of the area within the limit', async () => {
    expect(await idsIn([placeAt('far', 2.39, 48.89), placeAt('near', 2.351, 48.851)], 1)).toEqual(['near']);
  });

  it('keep only the places that serve the dish asked', async () => {
    const served = { ...placeAt('served', 2.35, 48.85, 'restaurant'), cuisine: 'thai' };
    const places = [served, placeAt('other', 2.35, 48.85, 'restaurant')];
    expect(
      (
        await firstValueFrom(
          prerenderedPlacesIn(() => of(places))({ bbox: BBOX, category: 'restaurants', limit: 25, dish: 'thai' })
        )
      ).map(({ id }) => id)
    ).toEqual(['served']);
  });
});
