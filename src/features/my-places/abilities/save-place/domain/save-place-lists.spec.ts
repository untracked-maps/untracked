import { concat, EMPTY, NEVER, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { PlaceList, PlaceLists, SavedPlace } from '../../../domain/place-lists';
import { type ListEdit, type SavedLists, savePlace } from './save-place';

const NAMES = { favouritesName: 'Favoris', sharedName: String };

const TODAY = '2026-12-04';
const LOUVRE: SavedPlace = { id: 'louvre', name: 'Louvre', coordinates: { longitude: 2.3376, latitude: 48.8606 } };
const FAVOURITES: PlaceList = { id: 'favourites', icon: 'heart', colour: '#D63A7A', places: [] };
const MUSEUMS: PlaceList = { id: 'list-1', name: 'Musées', icon: 'star', colour: '#E0862F', places: [], used: 1 };
const BARS: PlaceList = { id: 'list-2', name: 'Bars', icon: 'star', colour: '#2A5BD7', places: [], used: 2 };

const lastAfter = (stored: PlaceLists, edits: readonly ListEdit[]): SavedLists | undefined => {
  const shown: SavedLists[] = [];
  savePlace({ storedLists: () => of(stored), storeLists: () => of(undefined), ...NAMES, today: () => TODAY })({
    edits: concat(of(...edits), NEVER),
    elsewhere: EMPTY
  }).subscribe((saved) => {
    shown.push(saved);
  });
  return shown.at(-1);
};

const listAfter = (stored: PlaceLists, edits: readonly ListEdit[], id = 'list-1'): PlaceList | undefined =>
  lastAfter(stored, edits)?.lists.find((list) => list.id === id);

const STORED: PlaceLists = [FAVOURITES, MUSEUMS, BARS];

const UNDO: ListEdit = { kind: 'undone' };

const renamedTo = (name: string, list = 'list-1'): PlaceList | undefined =>
  listAfter(STORED, [{ kind: 'renamed', list, name }], list);

describe('an opened list', () => {
  it('is used last and tells the day it was opened', () => {
    expect(listAfter(STORED, [{ kind: 'opened', list: 'list-1' }])).toStrictEqual({ ...MUSEUMS, used: 3, openedOn: TODAY });
  });

  it('tells the visitor nothing', () => {
    expect(lastAfter(STORED, [{ kind: 'opened', list: 'list-1' }])?.told).toBeUndefined();
  });

  it('forgets its opening once a place is added', () => {
    expect(
      listAfter(STORED, [
        { kind: 'opened', list: 'list-1' },
        { kind: 'touched', list: 'list-1', place: LOUVRE }
      ])?.openedOn
    ).toBeUndefined();
  });

  it('leaves the change before it to undo', () => {
    expect(
      listAfter(STORED, [{ kind: 'touched', list: 'list-1', place: LOUVRE }, { kind: 'opened', list: 'list-1' }, UNDO])
    ).toStrictEqual({ ...MUSEUMS, used: 3, openedOn: TODAY });
  });

  it('changes nothing when the list is gone', () => {
    expect(lastAfter(STORED, [{ kind: 'opened', list: 'list-9' }])?.lists).toStrictEqual(STORED);
  });
});

describe('a renamed list', () => {
  it('takes the new name', () => {
    expect(renamedTo('Expos')?.name).toBe('Expos');
  });

  it('takes the new name trimmed and cut to 40 characters', () => {
    expect(renamedTo('  Les meilleurs restaurants du dimanche midi  ')?.name).toBe('Les meilleurs restaurants du dimanche mi');
  });

  it('may take its own name in another case', () => {
    expect(renamedTo('MUSÉES')?.name).toBe('MUSÉES');
  });

  it('keeps its name when the new one is empty', () => {
    expect(renamedTo('   ')?.name).toBe('Musées');
  });

  it('keeps its name when another list bears the new one', () => {
    expect(renamedTo(' bars ')?.name).toBe('Musées');
  });

  it('keeps its name when it is Favoris', () => {
    expect(renamedTo('Coups de cœur', 'favourites')).toStrictEqual(FAVOURITES);
  });

  it('keeps its use', () => {
    expect(renamedTo('Expos')?.used).toBe(1);
  });
});

describe('the look of a list', () => {
  it('takes a pictogram and a colour of the sets', () => {
    expect(listAfter(STORED, [{ kind: 'restyled', list: 'list-1', icon: 'book', colour: '#1E8E3E' }])).toStrictEqual({
      ...MUSEUMS,
      icon: 'book',
      colour: '#1E8E3E'
    });
  });

  it('refuses a pictogram of another set', () => {
    expect(listAfter(STORED, [{ kind: 'restyled', list: 'list-1', icon: 'rocket', colour: '#1E8E3E' }])).toStrictEqual(MUSEUMS);
  });

  it('refuses a colour of another set', () => {
    expect(listAfter(STORED, [{ kind: 'restyled', list: 'list-1', icon: 'book', colour: '#000000' }])).toStrictEqual(MUSEUMS);
  });
});

describe('a list hidden on the map', () => {
  it('is kept hidden', () => {
    expect(listAfter(STORED, [{ kind: 'hidden', list: 'list-1', hidden: true }])).toStrictEqual({ ...MUSEUMS, hidden: true });
  });

  it('is told hidden', () => {
    expect(lastAfter(STORED, [{ kind: 'hidden', list: 'list-1', hidden: true }])?.told).toStrictEqual({
      kind: 'hidden',
      list: { ...MUSEUMS, hidden: true }
    });
  });

  it('is kept shown again without a trace', () => {
    expect(listAfter([{ ...MUSEUMS, hidden: true }], [{ kind: 'hidden', list: 'list-1', hidden: false }])).toStrictEqual(
      MUSEUMS
    );
  });

  it('is told shown again', () => {
    expect(lastAfter([MUSEUMS], [{ kind: 'hidden', list: 'list-1', hidden: false }])?.told?.kind).toBe('shown');
  });

  it('stays hidden when the change before is undone', () => {
    expect(
      listAfter(STORED, [
        { kind: 'touched', list: 'list-1', place: LOUVRE },
        { kind: 'hidden', list: 'list-1', hidden: true },
        UNDO
      ])
    ).toStrictEqual({ ...MUSEUMS, hidden: true });
  });
});

describe('a place taken out of a list', () => {
  const holding: PlaceLists = [
    { ...FAVOURITES, places: [LOUVRE] },
    { ...MUSEUMS, places: [LOUVRE] }
  ];

  it('leaves the list', () => {
    expect(listAfter(holding, [{ kind: 'takenOut', list: 'list-1', place: LOUVRE }])?.places).toStrictEqual([]);
  });

  it('is told taken out of the list when another list holds it', () => {
    expect(lastAfter(holding, [{ kind: 'takenOut', list: 'list-1', place: LOUVRE }])?.told).toStrictEqual({
      kind: 'takenOut',
      list: { ...MUSEUMS, places: [LOUVRE] },
      place: LOUVRE
    });
  });

  it('is told it left their places when no other list holds it', () => {
    expect(
      lastAfter([{ ...MUSEUMS, places: [LOUVRE] }], [{ kind: 'takenOut', list: 'list-1', place: LOUVRE }])?.told
    ).toStrictEqual({
      kind: 'left'
    });
  });

  it('comes back when undone', () => {
    expect(listAfter(holding, [{ kind: 'takenOut', list: 'list-1', place: LOUVRE }, UNDO])?.places).toStrictEqual([LOUVRE]);
  });

  it('changes nothing when the list does not hold it', () => {
    expect(lastAfter(STORED, [{ kind: 'takenOut', list: 'list-1', place: LOUVRE }])).toStrictEqual(lastAfter(STORED, []));
  });

  it('changes nothing when the list is gone', () => {
    expect(lastAfter(holding, [{ kind: 'takenOut', list: 'list-9', place: LOUVRE }])?.lists).toStrictEqual(holding);
  });
});

describe('a deleted list', () => {
  it('leaves the lists', () => {
    expect(lastAfter(STORED, [{ kind: 'deleted', list: 'list-1' }])?.lists).toStrictEqual([FAVOURITES, BARS]);
  });

  it('is told deleted', () => {
    expect(lastAfter(STORED, [{ kind: 'deleted', list: 'list-1' }])?.told).toStrictEqual({ kind: 'deleted', list: MUSEUMS });
  });

  it('comes back in its place when undone', () => {
    expect(lastAfter(STORED, [{ kind: 'deleted', list: 'list-1' }, UNDO])?.lists).toStrictEqual(STORED);
  });

  it('spares Favoris', () => {
    expect(lastAfter(STORED, [{ kind: 'deleted', list: 'favourites' }])).toStrictEqual(lastAfter(STORED, []));
  });
});
