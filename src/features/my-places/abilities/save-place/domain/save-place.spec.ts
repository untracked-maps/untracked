import { concat, EMPTY, NEVER, type Observable, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { PlaceList, PlaceLists, SavedPlace } from '../../../domain/place-lists';
import { type ListEdit, type SavedLists, type StoreLists, savePlace } from './save-place';

const placeAt = (id: string, name: string, latitude = 48.8661): SavedPlace => ({
  id,
  name,
  coordinates: { longitude: 2.3125, latitude }
});

const TODAY = '2026-12-04';
const USED = { used: 1, addedOn: TODAY } as const;
const PALAIS = placeAt('palais', 'Grand Palais');
const PANTHEON = placeAt('pantheon', 'Panthéon', 48.8462);
const FAVOURITES: PlaceList = { id: 'favourites', icon: 'heart', colour: '#D63A7A', places: [] };
const SUNDAY: PlaceList = { id: 'list-4', name: 'Restos du dimanche', icon: 'star', colour: '#E0862F', places: [] };

const listNumbered = (number: string): PlaceList => ({ ...SUNDAY, id: `list-${number}`, name: number });

const storeNowhere: StoreLists = () => of(undefined);

type Options = {
  readonly stored?: Observable<PlaceLists>;
  readonly storeLists?: StoreLists;
};

const shownAfter = (stored: PlaceLists, edits: readonly ListEdit[], options: Options = {}): readonly SavedLists[] => {
  const shown: SavedLists[] = [];
  savePlace({
    storedLists: () => options.stored ?? of(stored),
    storeLists: options.storeLists ?? storeNowhere,
    favouritesName: 'Favoris',
    sharedName: String,
    today: () => TODAY
  })({ edits: concat(of(...edits), NEVER), elsewhere: EMPTY }).subscribe((saved) => {
    shown.push(saved);
  });
  return shown;
};

const lastAfter = (stored: PlaceLists, edits: readonly ListEdit[], options: Options = {}): SavedLists | undefined =>
  shownAfter(stored, edits, options).at(-1);

const listsAfter = (stored: PlaceLists, edits: readonly ListEdit[]): PlaceLists | undefined => lastAfter(stored, edits)?.lists;

const touch = (list: string, place: SavedPlace): ListEdit => ({ kind: 'touched', list, place });

const make = (name: string, place: SavedPlace): ListEdit => ({ kind: 'made', name, place });

const UNDO: ListEdit = { kind: 'undone' };

describe('touching a list', () => {
  it('saves the place in it, most recent first', () => {
    expect(listsAfter([], [touch('favourites', PALAIS), touch('favourites', PANTHEON)])).toStrictEqual([
      { ...FAVOURITES, places: [PANTHEON, PALAIS], used: 2, addedOn: TODAY }
    ]);
  });

  it('keeps only what names and places the place', () => {
    const richer = { ...PALAIS, phone: '+33 1 44 13 17 17', coordinates: { ...PALAIS.coordinates, altitude: 35 } };
    expect(listsAfter([], [touch('favourites', richer)])).toStrictEqual([{ ...FAVOURITES, places: [PALAIS], ...USED }]);
  });

  it('tells the list the place was saved in', () => {
    expect(lastAfter([], [touch('favourites', PALAIS)])?.told).toStrictEqual({
      kind: 'saved',
      list: { ...FAVOURITES, places: [PALAIS], ...USED }
    });
  });

  it('takes out a place the list holds', () => {
    expect(listsAfter([{ ...FAVOURITES, places: [PANTHEON, PALAIS] }], [touch('favourites', PALAIS)])).toStrictEqual([
      { ...FAVOURITES, places: [PANTHEON] }
    ]);
  });

  it('tells that a place taken out of its last list left the places', () => {
    expect(lastAfter([{ ...FAVOURITES, places: [PALAIS] }], [touch('favourites', PALAIS)])?.told).toStrictEqual({
      kind: 'left'
    });
  });

  it('tells nothing when the place stays in another list', () => {
    expect(
      lastAfter(
        [
          { ...FAVOURITES, places: [PALAIS] },
          { ...SUNDAY, places: [PALAIS] }
        ],
        [touch('favourites', PALAIS)]
      )?.told
    ).toBeUndefined();
  });

  it('changes only the list touched', () => {
    expect(listsAfter([FAVOURITES, SUNDAY], [touch('list-4', PALAIS)])).toStrictEqual([
      FAVOURITES,
      { ...SUNDAY, places: [PALAIS], ...USED }
    ]);
  });

  it('changes nothing when the list is gone', () => {
    expect(listsAfter([], [touch('list-9', PALAIS)])).toStrictEqual([FAVOURITES]);
  });
});

describe('undoing', () => {
  it('brings back the lists before the last change', () => {
    expect(listsAfter([], [touch('favourites', PALAIS), touch('favourites', PANTHEON), UNDO])).toStrictEqual([
      { ...FAVOURITES, places: [PALAIS], ...USED }
    ]);
  });

  it('tells nothing', () => {
    expect(lastAfter([], [touch('favourites', PALAIS), UNDO])?.told).toBeUndefined();
  });

  it('brings back the lists as they were', () => {
    expect(listsAfter([], [touch('favourites', PALAIS), UNDO])).toStrictEqual([FAVOURITES]);
  });

  it('undoes only once', () => {
    expect(listsAfter([], [touch('favourites', PALAIS), touch('favourites', PANTHEON), UNDO, UNDO])).toStrictEqual([
      { ...FAVOURITES, places: [PALAIS], ...USED }
    ]);
  });
});

describe('making a list', () => {
  it('adds a list with a star in the next colour', () => {
    expect(listsAfter([], [make('Restos du dimanche', PALAIS)])).toStrictEqual([
      FAVOURITES,
      { id: 'list-1', name: 'Restos du dimanche', icon: 'star', colour: '#E0862F', places: [PALAIS], used: 2, addedOn: TODAY }
    ]);
  });

  it('numbers the list after the highest number', () => {
    expect(listsAfter([FAVOURITES, SUNDAY], [make('Musées', PALAIS)])?.at(-1)?.id).toBe('list-5');
  });

  it('starts the colours again after the eighth list', () => {
    const lists = [FAVOURITES, ...['1', '2', '3', '4', '5', '6', '7'].map(listNumbered)];
    expect(listsAfter(lists, [make('Musées', PALAIS)])?.at(-1)?.colour).toBe('#D63A7A');
  });

  it('tells the new list the place was saved in', () => {
    expect(lastAfter([], [make('Musées', PALAIS)])?.told).toStrictEqual({
      kind: 'saved',
      list: { id: 'list-1', name: 'Musées', icon: 'star', colour: '#E0862F', places: [PALAIS], used: 2, addedOn: TODAY }
    });
  });

  it('keeps at most 40 characters of the name, without spaces around', () => {
    expect(listsAfter([], [make(`  ${'a'.repeat(39)} b`, PALAIS)])?.at(-1)?.name).toBe('a'.repeat(39));
  });

  it('makes no list without a name', () => {
    expect(listsAfter([], [make('   ', PALAIS)])).toStrictEqual([FAVOURITES]);
  });

  it('chooses Favoris under its shown name, whatever the case', () => {
    expect(listsAfter([], [make(' FAVORIS ', PALAIS)])).toStrictEqual([{ ...FAVOURITES, places: [PALAIS], ...USED }]);
  });

  it('chooses an existing list under its name', () => {
    expect(listsAfter([FAVOURITES, SUNDAY], [make('restos du dimanche', PALAIS)])).toStrictEqual([
      FAVOURITES,
      { ...SUNDAY, places: [PALAIS], ...USED }
    ]);
  });

  it('leaves the place in the existing list that holds it', () => {
    expect(listsAfter([{ ...FAVOURITES, places: [PALAIS] }], [make('Favoris', PALAIS)])).toStrictEqual([
      { ...FAVOURITES, places: [PALAIS] }
    ]);
  });
});

describe('making a list from my places', () => {
  it('tells the list was made', () => {
    expect(lastAfter([], [{ kind: 'made', name: 'Musées' }])?.told).toStrictEqual({ kind: 'made' });
  });

  it('tells nothing when a list already bears the name', () => {
    expect(lastAfter([FAVOURITES, SUNDAY], [{ kind: 'made', name: 'restos du dimanche' }])?.told).toBeUndefined();
  });
});
