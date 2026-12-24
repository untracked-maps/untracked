import { concat, EMPTY, NEVER, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { PlaceList, PlaceLists, SavedPlace } from '../../../domain/place-lists';
import type { ListInUse } from './lists-in-use';
import { type ListEdit, savePlace } from './save-place';

const NAMES = { favouritesName: 'Favoris', sharedName: String };

const TODAY = '2026-12-04';
const PALAIS: SavedPlace = { id: 'palais', name: 'Grand Palais', coordinates: { longitude: 2.3125, latitude: 48.8661 } };
const FAVOURITES: PlaceList = { id: 'favourites', icon: 'heart', colour: '#D63A7A', places: [] };
const MUSEUMS: PlaceList = { id: 'list-1', name: 'Musées', icon: 'star', colour: '#E0862F', places: [] };
const BARS: PlaceList = { ...MUSEUMS, id: 'list-2', name: 'Bars' };
const PARKS: PlaceList = { ...MUSEUMS, id: 'list-3', name: 'Parcs' };

const inUseAfter = (stored: PlaceLists, edits: readonly ListEdit[], today = TODAY): readonly ListInUse[] => {
  const shown: (readonly ListInUse[])[] = [];
  savePlace({ storedLists: () => of(stored), storeLists: () => of(undefined), ...NAMES, today: () => today })({
    edits: concat(of(...edits), NEVER),
    elsewhere: EMPTY
  }).subscribe(({ inUse }) => {
    shown.push(inUse);
  });
  return shown.at(-1) ?? [];
};

const idsAfter = (stored: PlaceLists, edits: readonly ListEdit[]): readonly string[] =>
  inUseAfter(stored, edits).map(({ list }) => list.id);

const addedOn = (day: string): PlaceLists => [{ ...FAVOURITES, places: [PALAIS], addedOn: day }];

const daysAgoOn = (day: string): number | undefined => inUseAfter(addedOn(day), [])[0]?.lastDone?.daysAgo;

const make = (name: string): ListEdit => ({ kind: 'made', name });

describe('the lists in use', () => {
  it('put Favoris first, whatever its use', () => {
    expect(
      idsAfter(
        [
          { ...MUSEUMS, used: 2 },
          { ...FAVOURITES, used: 1 }
        ],
        []
      )
    ).toEqual(['favourites', 'list-1']);
  });

  it('put the other lists last used first', () => {
    expect(idsAfter([FAVOURITES, { ...MUSEUMS, used: 1 }, { ...BARS, used: 3 }, { ...PARKS, used: 2 }], [])).toEqual([
      'favourites',
      'list-2',
      'list-3',
      'list-1'
    ]);
  });

  it('put the lists never used last, in the order kept', () => {
    expect(idsAfter([FAVOURITES, PARKS, BARS, { ...MUSEUMS, used: 1 }], [])).toEqual([
      'favourites',
      'list-1',
      'list-3',
      'list-2'
    ]);
  });

  it('put a list just made right after Favoris', () => {
    expect(idsAfter([FAVOURITES, { ...MUSEUMS, used: 4 }], [make('Bars')])).toEqual(['favourites', 'list-2', 'list-1']);
  });
});

describe('the day a place was added', () => {
  it('is today', () => {
    expect(daysAgoOn(TODAY)).toBe(0);
  });

  it('is told in days of the calendar', () => {
    expect(daysAgoOn('2026-11-29')).toBe(5);
  });

  it('is told up to 30 days', () => {
    expect(daysAgoOn('2026-11-04')).toBe(30);
  });

  it('is not told after 30 days', () => {
    expect(inUseAfter(addedOn('2026-11-03'), [])[0]).toStrictEqual({
      list: { ...FAVOURITES, places: [PALAIS], addedOn: '2026-11-03' }
    });
  });

  it('is today when the device went back in time', () => {
    expect(daysAgoOn('2026-12-05')).toBe(0);
  });

  it('is not told for a list without one', () => {
    expect(inUseAfter([FAVOURITES], [])).toStrictEqual([{ list: FAVOURITES }]);
  });

  it('is the day of the saving', () => {
    expect(inUseAfter([], [{ kind: 'touched', list: 'favourites', place: PALAIS }], '2026-12-01')[0]?.list.addedOn).toBe(
      '2026-12-01'
    );
  });
});

describe('a list made from the places', () => {
  it('holds no place', () => {
    expect(inUseAfter([], [make('Musées')])[1]?.list).toStrictEqual({ ...MUSEUMS, used: 1 });
  });

  it('is not made again under the name of a list', () => {
    expect(idsAfter([FAVOURITES, MUSEUMS], [make(' musées ')])).toEqual(['favourites', 'list-1']);
  });
});

describe('the day a list was opened', () => {
  it('is told rather than the day a place was added', () => {
    expect(inUseAfter([{ ...FAVOURITES, addedOn: '2026-12-01', openedOn: '2026-12-03' }], [])[0]?.lastDone).toStrictEqual({
      done: 'opened',
      daysAgo: 1
    });
  });

  it('is not told after 30 days', () => {
    expect(inUseAfter([{ ...FAVOURITES, openedOn: '2026-11-03' }], [])[0]?.lastDone).toBeUndefined();
  });
});
