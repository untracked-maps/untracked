import { EMPTY, lastValueFrom, type Observable, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { PlaceList, PlaceLists, SavedPlace, SharedList } from '../../../domain/place-lists';
import { type ListEdit, type SavedLists, savePlace } from './save-place';

const TODAY = '2026-12-05';
const LOUVRE: SavedPlace = { id: 'louvre', name: 'Louvre', coordinates: { longitude: 2.3376, latitude: 48.8606 } };
const ORSAY: SavedPlace = { id: 'orsay', name: 'Orsay', coordinates: { longitude: 2.3265, latitude: 48.86 } };
const FAVOURITES: PlaceList = { id: 'favourites', icon: 'heart', colour: '#D63A7A', places: [LOUVRE] };
const MUSEUMS: PlaceList = { id: 'list-1', name: 'Musées', icon: 'star', colour: '#E0862F', places: [LOUVRE], used: 1 };
const RECEIVED: SharedList = { name: 'Musées', icon: 'book', colour: '#2A5BD7', places: [ORSAY] };

const PORTS = {
  storedLists: (): Observable<PlaceLists> => of([]),
  storeLists: (): Observable<void> => of(undefined),
  favouritesName: 'Favoris',
  sharedName: (name: string): string => `${name} (shared)`,
  today: (): string => TODAY
};

const lastAfter = (stored: PlaceLists, edits: readonly ListEdit[]): Promise<SavedLists> =>
  lastValueFrom(savePlace({ ...PORTS, storedLists: () => of(stored) })({ edits: of(...edits), elsewhere: EMPTY }));

const receiving = (list: SharedList = RECEIVED): ListEdit => ({ kind: 'received', list });

const listsAfter = async (stored: PlaceLists, edits: readonly ListEdit[]): Promise<PlaceLists> =>
  (await lastAfter(stored, edits)).lists;

const ADDED: PlaceList = {
  id: 'list-1',
  name: 'Musées',
  icon: 'book',
  colour: '#2A5BD7',
  places: [ORSAY],
  used: 1,
  addedOn: TODAY
};

describe('a list received', () => {
  it('is added with its name, its look and its places, used last and added today', async () => {
    expect(await listsAfter([FAVOURITES], [receiving()])).toStrictEqual([FAVOURITES, ADDED]);
  });

  it('tells the list added', async () => {
    expect((await lastAfter([FAVOURITES], [receiving()])).told).toStrictEqual({ kind: 'received', list: ADDED });
  });

  it('keeps only what a saved place holds', async () => {
    const places = [{ ...ORSAY, kind: 'museum', ...{ fame: 3 } }];
    expect((await listsAfter([FAVOURITES], [receiving({ ...RECEIVED, places })]))[1]?.places).toStrictEqual([
      { ...ORSAY, kind: 'museum' }
    ]);
  });

  it('is added apart when its name is taken, whatever its case and spaces', async () => {
    const lists = await listsAfter([FAVOURITES, MUSEUMS], [receiving({ ...RECEIVED, name: ' musées ' })]);
    expect(lists.map(({ name }) => name)).toStrictEqual([undefined, 'Musées', 'musées (shared)']);
  });

  it('leaves the list of the same name as it was', async () => {
    expect((await listsAfter([FAVOURITES, MUSEUMS], [receiving()]))[1]).toStrictEqual(MUSEUMS);
  });

  it('is added apart from Favoris', async () => {
    expect((await listsAfter([FAVOURITES], [receiving({ ...RECEIVED, name: 'Favoris' })]))[1]?.name).toBe('Favoris (shared)');
  });
});

describe('the name of a list received', () => {
  it('cuts a long name to keep 40 characters with the mark of a list received', async () => {
    const name = 'Musées et jardins de la rive gauche 2026';
    expect((await listsAfter([FAVOURITES, { ...MUSEUMS, name }], [receiving({ ...RECEIVED, name })]))[2]?.name).toBe(
      'Musées et jardins de la rive ga (shared)'
    );
  });

  it('cuts a long name without a space before the mark of a list received', async () => {
    const name = 'Les musées et jardins de Paris centre';
    expect((await listsAfter([FAVOURITES, { ...MUSEUMS, name }], [receiving({ ...RECEIVED, name })]))[2]?.name).toBe(
      'Les musées et jardins de Paris (shared)'
    );
  });

  it('keeps a name that fits with the mark of a list received', async () => {
    const name = 'Musées et jardins de la rive ga';
    expect((await listsAfter([FAVOURITES, { ...MUSEUMS, name }], [receiving({ ...RECEIVED, name })]))[2]?.name).toBe(
      'Musées et jardins de la rive ga (shared)'
    );
  });
});

describe('a list received again', () => {
  it('adds the places it lacks to the list received before, keeping its look', async () => {
    const again = receiving({ ...RECEIVED, icon: 'cup', colour: '#1E8E3E', places: [ORSAY, LOUVRE] });
    expect((await listsAfter([FAVOURITES, MUSEUMS], [receiving(), again]))[2]).toStrictEqual({
      ...ADDED,
      id: 'list-2',
      name: 'Musées (shared)',
      places: [LOUVRE, ORSAY],
      used: 3
    });
  });
});

describe('a list received then undone', () => {
  it('leaves the lists as they were', async () => {
    expect(await listsAfter([FAVOURITES], [receiving(), { kind: 'undone' }])).toStrictEqual([FAVOURITES]);
  });
});
