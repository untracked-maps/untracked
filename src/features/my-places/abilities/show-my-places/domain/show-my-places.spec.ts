import { BehaviorSubject, firstValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { PlaceList, PlaceLists, SavedPlace } from '../../../domain/place-lists';
import { findMyPlaces, type MyPlace, showMyPlaces } from './show-my-places';

const placeAt = (id: string, name: string, latitude = 48.8661): SavedPlace => ({
  id,
  name,
  coordinates: { longitude: 2.3125, latitude }
});

const PALAIS = placeAt('palais', 'Grand Palais');
const LOUVRE = placeAt('louvre', 'Louvre', 48.8606);
const FAVOURITES: PlaceList = { id: 'favourites', icon: 'heart', colour: '#D63A7A', places: [] };
const MUSEUMS: PlaceList = { id: 'list-1', name: 'Musées', icon: 'star', colour: '#E0862F', places: [] };
const RESTAURANTS: PlaceList = { id: 'list-2', name: 'Restos', icon: 'star', colour: '#2A5BD7', places: [] };

const inList = (place: SavedPlace, { id, icon, colour }: PlaceList): MyPlace => ({ ...place, listId: id, icon, colour });

const shownOf = (lists: PlaceLists, shown = true, listed?: readonly SavedPlace[]): Promise<readonly MyPlace[]> =>
  firstValueFrom(showMyPlaces({ lists: of(lists), shown: of(shown), listed: of(listed) }));

describe('my places on the map', () => {
  it('are the places of every list, with the pictogram and colour of their list', async () => {
    expect(
      await shownOf([
        { ...FAVOURITES, places: [PALAIS] },
        { ...MUSEUMS, places: [LOUVRE] }
      ])
    ).toStrictEqual([inList(PALAIS, FAVOURITES), inList(LOUVRE, MUSEUMS)]);
  });

  it('keep what the place was saved with', async () => {
    const saved = {
      ...LOUVRE,
      kind: 'museum',
      address: { postalCode: '75001', addressLocality: 'Paris', addressCountry: 'FR' }
    };
    expect(await shownOf([{ ...MUSEUMS, places: [saved] }])).toStrictEqual([inList(saved, MUSEUMS)]);
  });

  it('take Favoris before a list used later', async () => {
    expect(
      await shownOf([
        { ...MUSEUMS, used: 2, places: [LOUVRE] },
        { ...FAVOURITES, used: 1, places: [LOUVRE] }
      ])
    ).toStrictEqual([inList(LOUVRE, FAVOURITES)]);
  });

  it('take the list used last before the others', async () => {
    expect(
      await shownOf([
        { ...MUSEUMS, used: 1, places: [LOUVRE] },
        { ...RESTAURANTS, used: 2, places: [LOUVRE] }
      ])
    ).toStrictEqual([inList(LOUVRE, RESTAURANTS)]);
  });

  it('take a list used before a list kept without a use', async () => {
    expect(
      await shownOf([
        { ...MUSEUMS, places: [LOUVRE] },
        { ...RESTAURANTS, used: 1, places: [LOUVRE] }
      ])
    ).toStrictEqual([inList(LOUVRE, RESTAURANTS)]);
  });

  it('keep the order of the lists kept without a use', async () => {
    expect(
      await shownOf([
        { ...MUSEUMS, places: [LOUVRE] },
        { ...RESTAURANTS, places: [LOUVRE] }
      ])
    ).toStrictEqual([inList(LOUVRE, MUSEUMS)]);
  });

  it('show the same place under another name close by once', async () => {
    expect(
      await shownOf([
        { ...FAVOURITES, places: [PALAIS] },
        { ...MUSEUMS, used: 1, places: [placeAt('other', 'le grand palais')] }
      ])
    ).toStrictEqual([inList(PALAIS, FAVOURITES)]);
  });

  it('are none when the visitor hides them', async () => {
    expect(await shownOf([{ ...FAVOURITES, places: [PALAIS] }], false)).toStrictEqual([]);
  });

  it('are only those listed while a category is chosen', async () => {
    expect(
      await shownOf([{ ...FAVOURITES, places: [PALAIS, LOUVRE] }], true, [placeAt('flore', 'Café de Flore', 48.854), LOUVRE])
    ).toStrictEqual([inList(LOUVRE, FAVOURITES)]);
  });

  it('follow the visitor hiding and showing them', () => {
    const shown = new BehaviorSubject(true);
    const seen: (readonly MyPlace[])[] = [];
    showMyPlaces({ lists: of([{ ...FAVOURITES, places: [PALAIS] }]), shown, listed: of(undefined) }).subscribe((places) => {
      seen.push(places);
    });
    shown.next(false);
    shown.next(true);
    expect(seen.map((places) => places.length)).toStrictEqual([1, 0, 1]);
  });
});

describe('a list hidden on the map', () => {
  it('leaves its places out', async () => {
    expect(
      await shownOf([
        { ...FAVOURITES, places: [PALAIS] },
        { ...MUSEUMS, hidden: true, places: [LOUVRE] }
      ])
    ).toStrictEqual([inList(PALAIS, FAVOURITES)]);
  });

  it('leaves a place that another list shows', async () => {
    expect(
      await shownOf([
        { ...MUSEUMS, used: 2, hidden: true, places: [LOUVRE] },
        { ...RESTAURANTS, used: 1, places: [LOUVRE] }
      ])
    ).toStrictEqual([inList(LOUVRE, RESTAURANTS)]);
  });
});

describe('my places for the search', () => {
  it('are the places of every list, hidden lists included', async () => {
    expect(
      await firstValueFrom(
        findMyPlaces(
          of([
            { ...FAVOURITES, places: [PALAIS] },
            { ...MUSEUMS, places: [LOUVRE], hidden: true }
          ])
        )
      )
    ).toStrictEqual([inList(PALAIS, FAVOURITES), inList(LOUVRE, MUSEUMS)]);
  });
});
