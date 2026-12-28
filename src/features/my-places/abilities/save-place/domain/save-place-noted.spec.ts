import { EMPTY, type Observable, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { PlaceList, PlaceLists, SavedPlace } from '../../../domain/place-lists';
import { type ListEdit, type SavedLists, savePlace } from './save-place';

const PALAIS: SavedPlace = { id: 'palais', name: 'Grand Palais', coordinates: { longitude: 2.3125, latitude: 48.8661 } };
const LOUVRE: SavedPlace = { id: 'louvre', name: 'Louvre', coordinates: { longitude: 2.3376, latitude: 48.8606 } };
const NOTED: SavedPlace = { ...PALAIS, note: 'Fermé le mardi' };
const FAVOURITES: PlaceList = { id: 'favourites', icon: 'heart', colour: '#D63A7A', places: [PALAIS, LOUVRE] };
const MUSEUMS: PlaceList = { id: 'list-1', name: 'Musées', icon: 'star', colour: '#E0862F', places: [LOUVRE] };
const NOTING: ListEdit = { kind: 'noted', place: PALAIS, note: 'Fermé le mardi' };

const shownAfter = (stored: PlaceLists, ...edits: readonly ListEdit[]): SavedLists | undefined => {
  const shown: SavedLists[] = [];
  savePlace({
    storedLists: (): Observable<PlaceLists> => of(stored),
    storeLists: () => of(undefined),
    favouritesName: 'Favoris',
    sharedName: (name) => `${name} (partagée)`,
    today: () => '2026-12-28'
  })({ edits: of(...edits), elsewhere: EMPTY }).subscribe((saved) => {
    shown.push(saved);
  });
  return shown.at(-1);
};

const placesAfter = (stored: PlaceLists, ...edits: readonly ListEdit[]): readonly (readonly SavedPlace[])[] | undefined =>
  shownAfter(stored, ...edits)?.lists.map(({ places }) => places);

describe('a note written on a place saved', () => {
  it('leaves the other places and the other lists as they are', () => {
    expect(shownAfter([FAVOURITES, MUSEUMS], NOTING)?.lists).toStrictEqual([
      { ...FAVOURITES, places: [NOTED, LOUVRE] },
      MUSEUMS
    ]);
  });

  it('leaves the very same list when it does not hold the place', () => {
    expect(shownAfter([FAVOURITES, MUSEUMS], NOTING)?.lists[1]).toBe(MUSEUMS);
  });

  it('stays when the change before is undone', () => {
    expect(
      placesAfter([FAVOURITES, MUSEUMS], { kind: 'touched', list: 'list-1', place: PALAIS }, NOTING, { kind: 'undone' })
    ).toStrictEqual([[NOTED, LOUVRE], [LOUVRE]]);
  });

  it('cannot be undone', () => {
    expect(shownAfter([FAVOURITES], NOTING)).not.toHaveProperty('undoable');
  });
});

describe('a place that arrives with a note', () => {
  it('does not bring back in another list a note erased', () => {
    expect(placesAfter([FAVOURITES, MUSEUMS], { kind: 'touched', list: 'list-1', place: NOTED })?.at(-1)).toStrictEqual([
      PALAIS,
      LOUVRE
    ]);
  });

  it('leaves behind the note of a list shared', () => {
    const list = { name: 'Expos', icon: 'star', colour: '#E0862F', places: [NOTED] } as const;
    expect(placesAfter([MUSEUMS], { kind: 'received', list })?.at(-1)).toStrictEqual([PALAIS]);
  });

  it('takes the note of the visitor in a list shared', () => {
    const list = { name: 'Expos', icon: 'star', colour: '#E0862F', places: [PALAIS] } as const;
    expect(placesAfter([{ ...FAVOURITES, places: [NOTED] }], { kind: 'received', list })?.at(-1)).toStrictEqual([NOTED]);
  });

  it('updates the lists of a transfer that brings nothing but notes', () => {
    const lists = [{ name: 'Musées', icon: 'star', colour: '#E0862F', places: [{ ...LOUVRE, note: 'Le soir' }] }] as const;
    expect(shownAfter([FAVOURITES, MUSEUMS], { kind: 'transferred', lists, shortcuts: false })?.told).toEqual({
      kind: 'transferred',
      places: 0,
      updated: true
    });
  });
});
