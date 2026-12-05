import { firstValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { PlaceList } from '../../../../domain/place-lists';
import { searchedPlaces } from './searched-places.presenter';

const LOUVRE = { id: 'louvre', name: 'Louvre', coordinates: { longitude: 2.3376, latitude: 48.8606 } };

const FAVOURITES: PlaceList = { id: 'favourites', icon: 'heart', colour: '#D63A7A', places: [] };

const MUSEUMS: PlaceList = { id: 'list-1', name: 'Musées', icon: 'star', colour: '#E0862F', places: [LOUVRE] };

describe('my places for the search', () => {
  it('tell the name, pictogram and colour of their list', async () => {
    expect(await firstValueFrom(searchedPlaces(of([MUSEUMS])))).toStrictEqual([
      { ...LOUVRE, list: { name: 'Musées', icon: 'star', colour: '#E0862F' } }
    ]);
  });

  it('call Favoris by its name in the language of the visitor', async () => {
    expect(await firstValueFrom(searchedPlaces(of([{ ...FAVOURITES, places: [LOUVRE] }])))).toStrictEqual([
      { ...LOUVRE, list: { name: 'Favourites', icon: 'heart', colour: '#D63A7A' } }
    ]);
  });

  it('tell the list that holds them', async () => {
    expect((await firstValueFrom(searchedPlaces(of([FAVOURITES, MUSEUMS]))))[0]?.list.name).toBe('Musées');
  });
});
