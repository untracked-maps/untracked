import { firstValueFrom, of, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Place } from '../../../domain/place';
import { isPinned, otherPlacesHidden, placesKept, placesPinned } from './category-on-map';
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

const NONE_OPEN = of(undefined);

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
      await firstValueFrom(
        placesPinned(of({ status: 'found', category: 'bakeries', places: [NOEL], framed: true }), of([]), NONE_OPEN)
      )
    ).toStrictEqual({ category: 'bakeries', places: [NOEL] });
  });

  it('are none while the category is looked for', async () => {
    expect(await firstValueFrom(placesPinned(of(SEARCHING), of([]), NONE_OPEN))).toBeUndefined();
  });
});

describe('a category on the map', () => {
  it('pins places once it is found', () => {
    expect(isPinned({ category: 'bakeries', places: [NOEL] })).toBe(true);
  });

  it('pins nothing before', () => {
    expect(isPinned(undefined)).toBe(false);
  });
});

describe('the places kept on the map', () => {
  it('are the places pinned once the category is found', async () => {
    expect(
      await firstValueFrom(placesKept(of({ status: 'found', category: 'bakeries', places: [NOEL], framed: true })))
    ).toStrictEqual([NOEL]);
  });

  it('are none while the category is looked for', async () => {
    expect(await firstValueFrom(placesKept(of(SEARCHING)))).toStrictEqual([]);
  });

  it('are all while the Métro is chosen', async () => {
    expect(await firstValueFrom(placesKept(of({ status: 'none-near', category: 'metro' })))).toBeUndefined();
  });

  it('are all while no category is chosen', async () => {
    expect(await firstValueFrom(placesKept(of({ status: 'closed' })))).toBeUndefined();
  });
});

describe('the places pinned apart from others', () => {
  const pons = { ...NOEL, id: 'boulangerie-pons', name: 'Boulangerie Pons' };
  const found = of({ status: 'found', category: 'bakeries', places: [NOEL, pons], framed: true } as const);

  it('leave out the place opened, which has its own larger dot', async () => {
    expect(await firstValueFrom(placesPinned(found, of([]), of('boulangerie-noel')))).toStrictEqual({
      category: 'bakeries',
      places: [pons]
    });
  });

  it('leave out the places drawn apart', async () => {
    expect(
      await firstValueFrom(placesPinned(found, of([{ id: 'louvre' }, { id: 'boulangerie-noel' }]), NONE_OPEN))
    ).toStrictEqual({
      category: 'bakeries',
      places: [pons]
    });
  });

  it('are none before the category is found', async () => {
    expect(await firstValueFrom(placesPinned(of(SEARCHING), of([{ id: 'boulangerie-noel' }]), NONE_OPEN))).toBeUndefined();
  });
});
