import { EMPTY, lastValueFrom, type Observable, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { PlaceList, PlaceLists, SavedPlace } from '../../../domain/place-lists';
import type { TransferredList } from '../../../domain/transfer';
import { type ListEdit, type SavedLists, savePlace } from './save-place';

const TODAY = '2026-12-06';
const CARNAVALET: SavedPlace = { id: 'carnavalet', name: 'Carnavalet', coordinates: { longitude: 2.3622, latitude: 48.8574 } };
const PICASSO: SavedPlace = { id: 'picasso', name: 'Picasso', coordinates: { longitude: 2.3624, latitude: 48.8598 } };
const FAVOURITES: PlaceList = { id: 'favourites', icon: 'heart', colour: '#D63A7A', places: [CARNAVALET] };
const MUSEUMS: PlaceList = { id: 'list-1', name: 'Musées', icon: 'star', colour: '#E0862F', places: [CARNAVALET], used: 1 };
const SENT: TransferredList = { name: 'Parcs', icon: 'tree', colour: '#1E8E3E', places: [PICASSO] };

const PORTS = {
  today: (): string => TODAY,
  favouritesName: 'Favoris',
  sharedName: (name: string): string => `${name} (partagée)`,
  storeLists: (): Observable<void> => of(undefined),
  storedLists: (): Observable<PlaceLists> => of([])
};

const lastAfter = (stored: PlaceLists, lists: readonly TransferredList[], shortcuts = false): Promise<SavedLists> =>
  lastValueFrom(
    savePlace({ ...PORTS, storedLists: () => of(stored) })({
      edits: of<ListEdit>({ kind: 'transferred', lists, shortcuts }),
      elsewhere: EMPTY
    })
  );

describe('the lists of a transfer', () => {
  it('add a list of a new name with its look and its places, used last and added today', async () => {
    expect((await lastAfter([FAVOURITES, MUSEUMS], [{ ...SENT, name: ' Parcs ' }])).lists).toStrictEqual([
      FAVOURITES,
      MUSEUMS,
      { id: 'list-2', name: 'Parcs', icon: 'tree', colour: '#1E8E3E', places: [PICASSO], used: 2, addedOn: TODAY }
    ]);
  });

  it('add an empty list without a day a place was added', async () => {
    expect((await lastAfter([FAVOURITES], [{ ...SENT, places: [] }])).lists[1]).toStrictEqual({
      id: 'list-1',
      name: 'Parcs',
      icon: 'tree',
      colour: '#1E8E3E',
      places: [],
      used: 1
    });
  });

  it('give a list of the same name the places it lacks, first, keeping its look', async () => {
    expect(
      (await lastAfter([FAVOURITES, MUSEUMS], [{ ...SENT, name: 'MUSÉES', places: [CARNAVALET, PICASSO] }])).lists
    ).toStrictEqual([FAVOURITES, { ...MUSEUMS, places: [PICASSO, CARNAVALET], used: 2, addedOn: TODAY }]);
  });

  it('fill Favoris whatever its name', async () => {
    expect((await lastAfter([FAVOURITES], [{ ...SENT, name: 'Favourites', favourites: true }])).lists).toStrictEqual([
      { ...FAVOURITES, places: [PICASSO, CARNAVALET], used: 1, addedOn: TODAY }
    ]);
  });

  it('fill Favoris wherever it stands among the lists', async () => {
    expect(
      (await lastAfter([MUSEUMS, FAVOURITES], [{ ...SENT, name: 'Favourites', favourites: true }])).lists[0]
    ).toStrictEqual(MUSEUMS);
  });

  it('change nothing when every place is already in its list', async () => {
    expect((await lastAfter([FAVOURITES, MUSEUMS], [{ ...SENT, name: 'Musées', places: [CARNAVALET] }])).lists).toStrictEqual([
      FAVOURITES,
      MUSEUMS
    ]);
  });
});

describe('the visitor is told of a transfer', () => {
  it('counts once a new place sent in several lists', async () => {
    expect(
      (
        await lastAfter(
          [{ ...FAVOURITES, places: [] }],
          [
            { ...SENT, places: [PICASSO, CARNAVALET] },
            { ...SENT, name: 'Sorties', places: [PICASSO] }
          ]
        )
      ).told
    ).toStrictEqual({ kind: 'transferred', places: 2, updated: true });
  });

  it('the number of places new to this device, each counted once', async () => {
    expect(
      (await lastAfter([FAVOURITES], [SENT, { ...SENT, name: 'Sorties', places: [PICASSO, CARNAVALET] }])).told
    ).toStrictEqual({
      kind: 'transferred',
      places: 1,
      updated: true
    });
  });

  it('that their places were updated when only lists change', async () => {
    expect((await lastAfter([FAVOURITES], [{ ...SENT, places: [CARNAVALET] }])).told).toStrictEqual({
      kind: 'transferred',
      places: 0,
      updated: true
    });
  });

  it('that their places were updated when only shortcuts change', async () => {
    expect((await lastAfter([FAVOURITES], [], true)).told).toStrictEqual({ kind: 'transferred', places: 0, updated: true });
  });

  it('that nothing changed when everything was already there', async () => {
    expect((await lastAfter([FAVOURITES], [{ ...SENT, name: 'Favoris', places: [CARNAVALET] }])).told).toStrictEqual({
      kind: 'transferred',
      places: 0,
      updated: false
    });
  });
});
