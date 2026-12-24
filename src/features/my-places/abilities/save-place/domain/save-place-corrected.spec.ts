import { EMPTY, type Observable, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { PlaceList, PlaceLists, SavedPlace } from '../../../domain/place-lists';
import { corrected } from './list-corrections';
import { type ListEdit, savePlace } from './save-place';

const PALAIS: SavedPlace = { id: 'palais', name: 'Grand Palais', coordinates: { longitude: 2.3125, latitude: 48.8661 } };
const LOUVRE: SavedPlace = { id: 'louvre', name: 'Louvre', coordinates: { longitude: 2.3376, latitude: 48.8606 } };
const FAVOURITES: PlaceList = { id: 'favourites', icon: 'heart', colour: '#D63A7A', places: [PALAIS, LOUVRE] };
const MUSEUMS: PlaceList = { id: 'list-1', name: 'Musées', icon: 'star', colour: '#E0862F', places: [PALAIS] };
const CORRECTION: ListEdit = { kind: 'corrected', place: 'palais', name: 'Grand Palais des Champs-Élysées' };
const RENAMED: SavedPlace = { ...PALAIS, name: 'Grand Palais des Champs-Élysées' };

const listsAfter = (stored: PlaceLists, ...edits: readonly ListEdit[]): PlaceLists | undefined => {
  const shown: PlaceLists[] = [];
  savePlace({
    storedLists: (): Observable<PlaceLists> => of(stored),
    storeLists: () => of(undefined),
    favouritesName: 'Favoris',
    sharedName: String,
    today: () => '2026-12-18'
  })({ edits: of(...edits), elsewhere: EMPTY }).subscribe(({ lists }) => {
    shown.push(lists);
  });
  return shown.at(-1);
};

describe('a corrected place', () => {
  it('takes its new name in every list', () => {
    expect(corrected({ kind: 'corrected', place: 'palais', name: RENAMED.name })([FAVOURITES, MUSEUMS])).toStrictEqual([
      { ...FAVOURITES, places: [RENAMED, LOUVRE] },
      { ...MUSEUMS, places: [RENAMED] }
    ]);
  });

  it('is renamed in the lists kept', () => {
    expect(listsAfter([FAVOURITES], CORRECTION)).toStrictEqual([{ ...FAVOURITES, places: [RENAMED, LOUVRE] }]);
  });

  it('keeps its new name when the change before is undone', () => {
    expect(
      listsAfter([FAVOURITES, MUSEUMS], { kind: 'touched', list: 'list-1', place: LOUVRE }, CORRECTION, { kind: 'undone' })
    ).toStrictEqual([
      { ...FAVOURITES, places: [RENAMED, LOUVRE] },
      { ...MUSEUMS, places: [RENAMED] }
    ]);
  });

  it('cannot be undone', () => {
    expect(listsAfter([FAVOURITES], CORRECTION, { kind: 'undone' })).toStrictEqual([
      { ...FAVOURITES, places: [RENAMED, LOUVRE] }
    ]);
  });
});
