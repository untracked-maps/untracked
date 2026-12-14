import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { SheetPlace } from '../../domain/open-place';
import { prerenderedPlaces } from './prerendered-places';

const SQUARE: SheetPlace = { id: 'square', name: 'Square Léa Martin', coordinates: { longitude: 2.36, latitude: 48.86 } };

const answering = (body: unknown) => (): Promise<Response> => Promise.resolve(Response.json(body));

const placesJoined = (places: unknown, details: unknown): Promise<readonly SheetPlace[]> =>
  firstValueFrom(prerenderedPlaces({ places: answering(places), details: answering(details) })());

const placesServed = (places: unknown): Promise<readonly SheetPlace[]> => placesJoined(places, []);

describe('the entrances of a place of the sheet', () => {
  const north = { longitude: 2.36, latitude: 48.8607 };

  it('reads the entrances of a place', async () => {
    expect(await placesServed([{ ...SQUARE, entrances: [north] }])).toEqual([{ ...SQUARE, entrances: [north] }]);
  });

  it('keeps only the entrances written as coordinates', async () => {
    expect(await placesServed([{ ...SQUARE, entrances: [north, { longitude: '2.36' }, 'north'] }])).toEqual([
      { ...SQUARE, entrances: [north] }
    ]);
  });

  it('reads no entrance from a list without coordinates', async () => {
    expect(await placesServed([{ ...SQUARE, entrances: ['north'] }])).toEqual([SQUARE]);
  });

  it('reads no entrance from entrances that are not a list', async () => {
    expect(await placesServed([{ ...SQUARE, entrances: north }])).toEqual([SQUARE]);
  });

  it('joins the entrances of a place by its id', async () => {
    expect(await placesJoined([SQUARE], [{ id: 'square', entrances: [north] }])).toEqual([{ ...SQUARE, entrances: [north] }]);
  });
});
