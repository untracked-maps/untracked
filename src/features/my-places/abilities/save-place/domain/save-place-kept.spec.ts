import { EMPTY, NEVER, type Observable, of, Subject, throwError } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { PlaceList, PlaceLists, SavedPlace } from '../../../domain/place-lists';
import { type ListEdit, type SavedLists, type StoreLists, savePlace } from './save-place';

const PALAIS: SavedPlace = { id: 'palais', name: 'Grand Palais', coordinates: { longitude: 2.3125, latitude: 48.8661 } };
const FAVOURITES: PlaceList = { id: 'favourites', icon: 'heart', colour: '#D63A7A', places: [] };
const SUNDAY: PlaceList = { id: 'list-4', name: 'Restos du dimanche', icon: 'star', colour: '#E0862F', places: [] };
const PARIS_8 = { postalCode: '75008', addressLocality: 'Paris', addressCountry: 'FR' } as const;
const SAVE: ListEdit = { kind: 'touched', list: 'favourites', place: PALAIS };

const storeNowhere: StoreLists = () => of(undefined);

type Visit = {
  readonly stored?: Observable<PlaceLists>;
  readonly edits?: Observable<ListEdit>;
  readonly storeLists?: StoreLists;
};

const shownIn = ({ stored = of([]), edits = NEVER, storeLists = storeNowhere }: Visit): readonly SavedLists[] => {
  const shown: SavedLists[] = [];
  savePlace({
    storedLists: () => stored,
    storeLists,
    favouritesName: 'Favoris',
    sharedName: String,
    today: () => '2026-12-04'
  })({ edits, elsewhere: EMPTY }).subscribe((saved) => {
    shown.push(saved);
  });
  return shown;
};

const listsIn = (visit: Visit): PlaceLists | undefined => shownIn(visit).at(-1)?.lists;

describe('the lists of a first visit', () => {
  it('hold only an empty Favoris', () => {
    expect(listsIn({})).toStrictEqual([FAVOURITES]);
  });

  it('are those kept on the device', () => {
    expect(listsIn({ stored: of([{ ...FAVOURITES, places: [PALAIS] }]) })).toStrictEqual([{ ...FAVOURITES, places: [PALAIS] }]);
  });

  it('put Favoris back when the device lost it', () => {
    expect(listsIn({ stored: of([SUNDAY]) })).toStrictEqual([FAVOURITES, SUNDAY]);
  });

  it('are read once from the device', () => {
    expect(shownIn({ stored: of([], [SUNDAY]) }).map(({ lists }) => lists)).toStrictEqual([[FAVOURITES]]);
  });

  it('start with Favoris when the device cannot be read', () => {
    expect(listsIn({ stored: throwError(() => new Error('The storage is locked.')) })).toStrictEqual([FAVOURITES]);
  });
});

describe('the lists kept on the device', () => {
  it('are kept after each change', () => {
    const kept: PlaceLists[] = [];
    shownIn({
      edits: of(SAVE),
      storeLists: (lists) => {
        kept.push(lists);
        return of(undefined);
      }
    });
    expect(kept).toStrictEqual([[{ ...FAVOURITES, places: [PALAIS], used: 1, addedOn: '2026-12-04' }]]);
  });

  it('change on screen even when the device refuses them', () => {
    expect(listsIn({ edits: of(SAVE), storeLists: () => throwError(() => new Error('Full.')) })).toStrictEqual([
      { ...FAVOURITES, places: [PALAIS], used: 1, addedOn: '2026-12-04' }
    ]);
  });

  it('are shared by every reader', () => {
    const edits = new Subject<ListEdit>();
    const saved$ = savePlace({
      storedLists: () => of([]),
      storeLists: storeNowhere,
      favouritesName: 'Favoris',
      sharedName: String,
      today: () => '2026-12-04'
    })({ edits, elsewhere: EMPTY });
    const first: SavedLists[] = [];
    const second: SavedLists[] = [];
    saved$.subscribe((saved) => {
      first.push(saved);
    });
    edits.next(SAVE);
    saved$.subscribe((saved) => {
      second.push(saved);
    });
    expect(second).toStrictEqual(first.slice(-1));
  });

  it('starts with the lists before any change', () => {
    expect(shownIn({ edits: of(SAVE) }).length).toBe(2);
  });
});

describe('the lists read from the device', () => {
  it('are read again once nobody follows them any more', () => {
    const reads: string[] = [];
    const storedLists = (): Observable<PlaceLists> => {
      reads.push('read');
      return of([]);
    };
    const saved$ = savePlace({
      storedLists,
      storeLists: storeNowhere,
      favouritesName: 'Favoris',
      sharedName: String,
      today: () => '2026-12-04'
    })({
      edits: NEVER,
      elsewhere: EMPTY
    });
    saved$.subscribe().unsubscribe();

    saved$.subscribe();

    expect(reads).toHaveLength(2);
  });
});

const savedAs = (place: SavedPlace): readonly SavedPlace[] | undefined =>
  listsIn({ edits: of({ kind: 'touched', list: 'favourites', place }) })?.[0]?.places;

describe('a saved place', () => {
  it('keeps the type of the place', () => {
    expect(savedAs({ ...PALAIS, kind: 'museum' })).toStrictEqual([{ ...PALAIS, kind: 'museum' }]);
  });

  it('keeps the address of the place', () => {
    const address = { houseNumber: '3', street: 'Avenue du Général Eisenhower', ...PARIS_8 };
    expect(savedAs({ ...PALAIS, address })).toStrictEqual([{ ...PALAIS, address }]);
  });

  it('keeps only the fields of an address', () => {
    const district = { ...PARIS_8, district: '8e' };
    expect(savedAs({ ...PALAIS, address: district })).toStrictEqual([{ ...PALAIS, address: PARIS_8 }]);
  });
});

const UNDO: ListEdit = { kind: 'undone' };

const SAVE_IN_SUNDAY: ListEdit = { ...SAVE, list: 'list-4' };

const undoableAfter = (stored: PlaceLists, ...edits: readonly ListEdit[]): true | undefined =>
  shownIn({ stored: of(stored), edits: of(...edits) }).at(-1)?.undoable;

describe('a change', () => {
  it('can be undone', () => {
    expect(undoableAfter([], SAVE)).toBe(true);
  });

  it('can be undone no more once undone', () => {
    expect(undoableAfter([], SAVE, UNDO)).toBeUndefined();
  });

  it('is told no more once undone', () => {
    expect(Object.keys(shownIn({ stored: of([]), edits: of(SAVE, UNDO) }).at(-1) ?? {})).toStrictEqual(['lists', 'inUse']);
  });

  it('can be undone no more once the place left another list without a word', () => {
    expect(undoableAfter([{ ...FAVOURITES, places: [PALAIS] }, SUNDAY], SAVE_IN_SUNDAY, SAVE)).toBeUndefined();
  });

  it('can still be undone after another that did nothing', () => {
    expect(listsIn({ edits: of(SAVE, SAVE_IN_SUNDAY, UNDO) })).toStrictEqual([FAVOURITES]);
  });
});
