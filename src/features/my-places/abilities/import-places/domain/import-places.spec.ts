import { firstValueFrom, type Observable, of, throwError } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { SavedPlace } from '../../../domain/place-lists';
import type { GooglePlace } from './google-places';
import { type GoogleLabel, type Imported, importPlaces, type Takeout, type TakeoutFile } from './import-places';

const LOUVRE: SavedPlace = { id: 'paris-0001', name: 'Le Louvre', coordinates: { longitude: 2.3376, latitude: 48.8606 } };
const BAUX: GooglePlace = { name: 'Les Baux', coordinates: { longitude: 4.7953, latitude: 43.7442 } };
const BAUX_SAVED: SavedPlace = {
  id: 'google:Les Baux@43.7442,4.7953',
  name: 'Les Baux',
  coordinates: { longitude: 4.7953, latitude: 43.7442 }
};
const EMPTY: Takeout = { lists: [], starred: [], labelled: [] };

type Import = {
  readonly takeout?: Partial<Takeout>;
  readonly known?: readonly SavedPlace[];
  readonly size?: number;
  readonly files?: () => Observable<readonly TakeoutFile[]>;
};

const imported = ({
  takeout = {},
  known = [LOUVRE],
  size = 1,
  files = (): Observable<readonly TakeoutFile[]> => of([])
}: Import): Promise<Imported> =>
  firstValueFrom(
    importPlaces({
      knownPlaces: () => of(known),
      readTakeout: () => of({ ...EMPTY, ...takeout }),
      starredName: 'Lieux suivis'
    })(of({ size, files }))
  );

const listed = async (input: Import): Promise<unknown> => {
  const answer = await imported(input);
  return answer.kind === 'imported' ? answer : undefined;
};

describe('the lists of an export', () => {
  it('gives each list of the export its own colour, in the order of the colours of the lists', async () => {
    const lists = Array.from({ length: 9 }, (_, index) => ({ name: `Liste ${index}`, places: [] }));
    expect(await listed({ takeout: { lists } })).toMatchObject({
      transfer: { lists: [{ colour: '#D63A7A' }, {}, {}, {}, {}, {}, {}, {}, { colour: '#D63A7A', icon: 'star' }] }
    });
  });

  it('marks only the favourites of the export as Favoris', async () => {
    expect(await listed({ takeout: { lists: [{ name: 'Provence', places: [] }] } })).toMatchObject({
      transfer: { lists: [{ name: 'Provence', icon: 'star', colour: '#D63A7A', places: [] }] }
    });
  });

  it('gives a list that is not the favourites no mark of favourites', async () => {
    const answer = await imported({ takeout: { lists: [{ name: 'Provence', places: [] }] } });
    expect(answer.kind === 'imported' ? Object.keys(answer.transfer.lists[0] ?? {}) : []).toStrictEqual([
      'name',
      'icon',
      'colour',
      'places'
    ]);
  });

  it('joins the favourites of the export to Favoris', async () => {
    expect(await listed({ takeout: { lists: [{ name: 'Favorite places', places: [], favourites: true }] } })).toMatchObject({
      transfer: { lists: [{ favourites: true }] }
    });
  });
});

describe('the places of an export', () => {
  it('keeps a place of the export at its position, under an identifier of its name and position', async () => {
    expect(await listed({ takeout: { lists: [{ name: 'Provence', places: [BAUX] }] } })).toMatchObject({
      transfer: { lists: [{ places: [BAUX_SAVED] }] }
    });
  });

  it('draws the starred places with a golden star', async () => {
    expect(await listed({ takeout: { starred: [BAUX] } })).toMatchObject({
      transfer: { lists: [{ name: 'Lieux suivis', icon: 'star', colour: '#C7972B', places: [BAUX_SAVED] }] }
    });
  });

  it('finds a place by its name whatever its article and accents', async () => {
    expect(await listed({ takeout: { lists: [{ name: 'Paris', places: [{ name: 'Louvre' }] }] } })).toMatchObject({
      transfer: { lists: [{ places: [LOUVRE] }] }
    });
  });

  it('names a place without a name by its position', async () => {
    const pin: GooglePlace = { coordinates: { longitude: 4.594_45, latitude: 43.724_819 } };
    expect(await listed({ takeout: { starred: [pin] } })).toMatchObject({
      transfer: { lists: [{ places: [{ id: 'google:43.72482, 4.59445@43.724819,4.59445', name: '43.72482, 4.59445' }] }] }
    });
  });

  it('finds no place by a name two places bear', async () => {
    const other: SavedPlace = { ...LOUVRE, id: 'lyon-0001' };
    expect(
      await listed({ known: [LOUVRE, other], takeout: { lists: [{ name: 'Paris', places: [{ name: 'Louvre' }] }] } })
    ).toMatchObject({ notFound: ['Louvre'] });
  });

  it('keeps once a place met twice in a list', async () => {
    expect(await listed({ takeout: { lists: [{ name: 'Provence', places: [BAUX, BAUX] }] } })).toMatchObject({
      transfer: { lists: [{ places: [BAUX_SAVED] }] }
    });
  });

  it('tells no place not found when every place is found', async () => {
    expect(await listed({ takeout: { lists: [{ name: 'Provence', places: [BAUX] }] } })).toMatchObject({ notFound: [] });
  });

  it('tells a name not found once, however many lists hold it', async () => {
    const places: readonly GooglePlace[] = [{ name: 'Chez Janou' }];
    expect(await listed({ takeout: { lists: [{ name: 'Paris', places }], starred: places } })).toMatchObject({
      notFound: ['Chez Janou']
    });
  });
});

describe('what an import tells', () => {
  it('tells no note when no place has one', async () => {
    expect(await listed({ takeout: { lists: [{ name: 'Provence', places: [BAUX] }] } })).toMatchObject({ noted: false });
  });

  it('tells a note of a starred place', async () => {
    expect(await listed({ takeout: { starred: [{ ...BAUX, noted: true }] } })).toMatchObject({ noted: true });
  });

  it('does not tell the lists missing when the export holds some', async () => {
    expect(await listed({ takeout: { lists: [{ name: 'Provence', places: [] }] } })).toMatchObject({ listsMissing: false });
  });
});

const GORDES: GooglePlace = { name: 'Gordes', coordinates: { longitude: 5.2, latitude: 43.91 } };

const shortcutsOf = (...labelled: readonly GoogleLabel[]): Promise<unknown> => listed({ takeout: { labelled } });

describe('the home and the work of an export', () => {
  it('takes the work of the export', async () => {
    expect(await shortcutsOf({ shortcut: 'work', place: BAUX })).toMatchObject({
      transfer: { lists: [], shortcuts: { work: BAUX_SAVED, own: [] } }
    });
  });

  it('takes the first home of the export', async () => {
    const answer = await shortcutsOf({ shortcut: 'home', place: BAUX }, { shortcut: 'home', place: GORDES });
    expect(answer).toMatchObject({ transfer: { shortcuts: { home: BAUX_SAVED } } });
  });

  it('takes the home apart from the work', async () => {
    const answer = await shortcutsOf({ shortcut: 'work', place: BAUX }, { shortcut: 'home', place: GORDES });
    expect(answer).toMatchObject({ transfer: { shortcuts: { home: { name: 'Gordes' }, work: BAUX_SAVED } } });
  });

  it('looks for no other home than the first', async () => {
    const answer = await shortcutsOf({ shortcut: 'home', place: BAUX }, { shortcut: 'home', place: { name: 'Chez moi' } });
    expect(answer).toMatchObject({ notFound: [] });
  });

  it('gives no home when the place labelled home is not found', async () => {
    expect(await shortcutsOf({ shortcut: 'home', place: { name: 'Chez moi' } })).toStrictEqual({
      kind: 'imported',
      transfer: { lists: [], shortcuts: { own: [] } },
      notFound: ['Chez moi'],
      noted: false,
      listsMissing: true
    });
  });

  it('reads an export whose work alone is labelled', async () => {
    expect(await imported({ takeout: { labelled: [{ shortcut: 'work', place: BAUX }] } })).toMatchObject({ kind: 'imported' });
  });
});

describe('the exports refused', () => {
  it('finds nothing to import in an export without places', async () => {
    expect(await imported({})).toStrictEqual({ kind: 'empty' });
  });

  it('tells a file that could not be opened unreadable', async () => {
    expect(await imported({ files: () => throwError(() => new Error('Unreadable.')) })).toStrictEqual({ kind: 'unreadable' });
  });

  it('reads a file of 100 MB', async () => {
    expect(await imported({ size: 100_000_000 })).toStrictEqual({ kind: 'empty' });
  });

  it('reads no file over 100 MB', async () => {
    const files = (): Observable<readonly TakeoutFile[]> => throwError(() => new Error('Read.'));
    expect(await imported({ size: 100_000_001, files })).toStrictEqual({ kind: 'too large' });
  });
});
