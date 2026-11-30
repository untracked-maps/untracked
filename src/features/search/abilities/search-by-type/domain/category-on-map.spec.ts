import { firstValueFrom, of, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Place } from '../../../domain/place';
import { otherPlacesHidden, placesPinned } from './category-on-map';
import type { KindSearch } from './search-by-type';

const SEARCHING: KindSearch = { status: 'searching', category: 'bakeries' };

const NOEL: Place = {
  id: 'boulangerie-noel',
  name: 'Boulangerie Noel',
  kind: 'bakery',
  address: { postalCode: '75001', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.354, latitude: 48.857 },
  fame: 0
};

const UNAVAILABLE: KindSearch = { status: 'unavailable', category: 'bakeries' };

describe('the other places of the map', () => {
  it('are hidden while a category is looked for', async () => {
    expect(await firstValueFrom(otherPlacesHidden(of(SEARCHING)))).toBe(true);
  });

  it('stay while the Métro is chosen', async () => {
    expect(await firstValueFrom(otherPlacesHidden(of({ status: 'none-near', category: 'metro' })))).toBe(false);
  });

  it('stay while no category is chosen', async () => {
    expect(await firstValueFrom(otherPlacesHidden(of({ status: 'closed' })))).toBe(false);
  });

  it('are told once while the category stays chosen', async () => {
    const told = otherPlacesHidden(of(SEARCHING, UNAVAILABLE)).pipe(toArray());

    expect(await firstValueFrom(told)).toStrictEqual([true]);
  });
});

describe('the places pinned on the map', () => {
  it('are the places of the category found', async () => {
    expect(
      await firstValueFrom(placesPinned(of({ status: 'found', category: 'bakeries', places: [NOEL], framed: true })))
    ).toStrictEqual({ category: 'bakeries', places: [NOEL] });
  });

  it('are none while the category is looked for', async () => {
    expect(await firstValueFrom(placesPinned(of(SEARCHING)))).toBeUndefined();
  });
});
