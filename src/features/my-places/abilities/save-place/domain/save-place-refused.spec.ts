import { EMPTY, of, throwError } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { PlaceList, SavedPlace } from '../../../domain/place-lists';
import { type ListEdit, type SavedLists, savePlace } from './save-place';

const LOUVRE: SavedPlace = { id: 'louvre', name: 'Louvre', coordinates: { longitude: 2.3377, latitude: 48.8606 } };
const FAVOURITES: PlaceList = { id: 'favourites', icon: 'heart', colour: '#D63A7A', places: [] };
const ORSAY: SavedPlace = { ...LOUVRE, id: 'orsay', name: 'Musée d’Orsay' };
const BARS: PlaceList = { ...FAVOURITES, id: 'list-4', name: 'Bars', places: [ORSAY] };

const shownOnFullDevice = (...edits: readonly ListEdit[]): readonly SavedLists[] => {
  const shown: SavedLists[] = [];
  savePlace({
    storedLists: () => of([FAVOURITES, BARS]),
    storeLists: () => throwError(() => new Error('Full.')),
    favouritesName: 'Favoris',
    sharedName: String,
    today: () => '2026-12-04'
  })({ edits: of(...edits), elsewhere: EMPTY }).subscribe((saved) => {
    shown.push(saved);
  });
  return shown;
};

const SAVE: ListEdit = { kind: 'touched', list: 'favourites', place: LOUVRE };

describe('a change that a full device refuses', () => {
  it('leaves the lists as they were, with nothing to undo', () => {
    expect(shownOnFullDevice(SAVE).at(-1)).toStrictEqual({
      lists: [FAVOURITES, BARS],
      told: { kind: 'refused', place: true },
      inUse: shownOnFullDevice()[0]?.inUse
    });
  });

  it('is told each time', () => {
    expect(shownOnFullDevice(SAVE, SAVE)).toHaveLength(3);
  });

  it('is told as a place when a new list was made for it', () => {
    expect(shownOnFullDevice({ kind: 'made', name: 'Musées', place: LOUVRE }).at(-1)?.told).toStrictEqual({
      kind: 'refused',
      place: true
    });
  });

  it('is told as a change when no place was saved', () => {
    expect(shownOnFullDevice({ kind: 'made', name: 'Musées' }).at(-1)?.told).toStrictEqual({ kind: 'refused', place: false });
  });

  it('is told as a change when a list was renamed', () => {
    expect(shownOnFullDevice({ kind: 'renamed', list: 'list-4', name: 'Brunchs' }).at(-1)?.told).toStrictEqual({
      kind: 'refused',
      place: false
    });
  });

  it('is not told when a place kept is corrected', () => {
    expect(shownOnFullDevice({ kind: 'corrected', place: 'orsay', name: 'Orsay' })).toHaveLength(1);
  });

  it('is not told when the visitor only opened a list', () => {
    expect(shownOnFullDevice({ kind: 'opened', list: 'list-4' })).toHaveLength(1);
  });
});
