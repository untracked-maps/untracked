import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { SavedPlace } from '../../../../domain/place-lists';
import { localLists } from './local-lists';

const PALAIS = { id: 'node/1', name: 'Grand Palais', coordinates: { longitude: 2.3125, latitude: 48.8661 } };

const PARIS_8 = { postalCode: '75008', addressLocality: 'Paris', addressCountry: 'FR' };

const placesRead = async (places: unknown): Promise<readonly SavedPlace[] | undefined> => {
  const text = JSON.stringify([{ id: 'favourites', icon: 'heart', colour: '#D63A7A', places }]);
  const lists = await firstValueFrom(localLists({ getItem: () => text, setItem: (): void => undefined }).storedLists());
  return lists[0]?.places;
};

describe('the type of a saved place kept on this device', () => {
  it('read the type of a place', async () => {
    expect(await placesRead([{ ...PALAIS, kind: 'museum' }])).toStrictEqual([{ ...PALAIS, kind: 'museum' }]);
  });

  it('read a type that is not text as no type', async () => {
    expect(await placesRead([{ ...PALAIS, kind: 7 }])).toStrictEqual([PALAIS]);
  });
});

describe('the address of a saved place kept on this device', () => {
  it('read the address of a place', async () => {
    const address = { houseNumber: '3', street: 'Avenue du Général Eisenhower', ...PARIS_8 };
    expect(await placesRead([{ ...PALAIS, address }])).toStrictEqual([{ ...PALAIS, address }]);
  });

  it('read an address without a number or a street', async () => {
    expect(await placesRead([{ ...PALAIS, address: PARIS_8 }])).toStrictEqual([{ ...PALAIS, address: PARIS_8 }]);
  });

  it('read a number that is not text as no number', async () => {
    expect(await placesRead([{ ...PALAIS, address: { ...PARIS_8, houseNumber: 3 } }])).toStrictEqual([
      { ...PALAIS, address: PARIS_8 }
    ]);
  });

  it('read a street that is not text as no street', async () => {
    expect(await placesRead([{ ...PALAIS, address: { ...PARIS_8, street: 3 } }])).toStrictEqual([
      { ...PALAIS, address: PARIS_8 }
    ]);
  });

  it('read an address without a postal code as no address', async () => {
    expect(await placesRead([{ ...PALAIS, address: { ...PARIS_8, postalCode: 75_008 } }])).toStrictEqual([PALAIS]);
  });

  it('read an address without a town as no address', async () => {
    expect(await placesRead([{ ...PALAIS, address: { ...PARIS_8, addressLocality: null } }])).toStrictEqual([PALAIS]);
  });

  it('read an address without a country as no address', async () => {
    expect(await placesRead([{ ...PALAIS, address: { ...PARIS_8, addressCountry: [] } }])).toStrictEqual([PALAIS]);
  });

  it('read an address that is not an object as no address', async () => {
    expect(await placesRead([{ ...PALAIS, address: '75008 Paris' }])).toStrictEqual([PALAIS]);
  });
});
