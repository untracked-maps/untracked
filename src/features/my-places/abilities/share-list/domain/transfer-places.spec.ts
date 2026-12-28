import { firstValueFrom, NEVER, type Observable, of, throwError } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { PlaceList, SavedPlace } from '../../../domain/place-lists';
import type { Shortcuts } from '../../../domain/shortcuts';
import type { SentCategory } from '../../../domain/transfer';
import { type Received, receiveLink } from './share-list';
import { type TransferLink, transferPlaces, transferRead } from './transfer-places';

const ORSAY: SavedPlace = { id: 'paris-0003', name: 'Orsay', coordinates: { longitude: 2.3265, latitude: 48.86 } };
const PICASSO: SavedPlace = { id: 'W9', name: 'Musée Picasso', coordinates: { longitude: 2.3624, latitude: 48.8598 } };
const FAVOURITES: PlaceList = { id: 'favourites', icon: 'heart', colour: '#D63A7A', places: [ORSAY], used: 3 };
const PARKS: PlaceList = { id: 'list-1', name: 'Parcs', icon: 'tree', colour: '#1E8E3E', places: [PICASSO], hidden: true };
const EMPTY: PlaceList = { ...FAVOURITES, places: [] };
const NO_SHORTCUT: Shortcuts = { own: [] };
const LINK: TransferLink = {
  lists: [
    { name: 'Favoris', icon: 'heart', colour: '#D63A7A', places: [{ id: 'paris-0003' }], favourites: true },
    { name: 'Parcs', icon: 'tree', colour: '#1E8E3E', places: [PICASSO] }
  ],
  home: { id: 'paris-0003' },
  work: PICASSO,
  own: [{ name: 'Piscine', icon: 'sport', place: PICASSO }]
};
const ADDED: readonly SentCategory[] = [{ category: 'bakeries', name: 'Du pain' }, { category: 'parks' }];

const linkWritten = async (
  lists: readonly PlaceList[],
  shortcuts: Shortcuts,
  categories: { readonly categories?: readonly SentCategory[] } = {}
): Promise<string | undefined> =>
  firstValueFrom(
    transferPlaces({
      knownPlaces: () => of([ORSAY]),
      writeTransfer: (link) => of(JSON.stringify(link)),
      favouritesName: 'Favoris'
    })(of({ lists, shortcuts, ...categories }))
  );

const receivedFrom = (
  link: Observable<TransferLink | undefined>,
  known: () => Observable<readonly SavedPlace[]> = () => of([ORSAY])
): Promise<Received> =>
  firstValueFrom(receiveLink({ knownPlaces: known, readLink: () => of(undefined), readTransfer: () => link })());

describe('transferring their places', () => {
  it('sends every list, Favoris marked, and every shortcut, a place of the app by its identifier', async () => {
    expect(
      await linkWritten([FAVOURITES, PARKS], {
        home: ORSAY,
        work: PICASSO,
        own: [{ id: 'shortcut-2', name: 'Piscine', icon: 'sport', place: PICASSO }]
      })
    ).toBe(JSON.stringify(LINK));
  });

  it('sends the categories added', async () => {
    expect(await linkWritten([PARKS], NO_SHORTCUT, { categories: ADDED })).toBe(
      JSON.stringify({ lists: LINK.lists.slice(1), own: [], categories: ADDED })
    );
  });

  it('sends nothing when only categories were added', async () => {
    expect(await linkWritten([EMPTY], NO_SHORTCUT, { categories: ADDED })).toBeUndefined();
  });

  it('sends nothing when nothing is saved', async () => {
    expect(await linkWritten([EMPTY], NO_SHORTCUT)).toBeUndefined();
  });

  it('sends a list holding a place', async () => {
    expect(await linkWritten([EMPTY, PARKS], NO_SHORTCUT)).toBeDefined();
  });

  it('sends Maison alone', async () => {
    expect(await linkWritten([EMPTY], { home: PICASSO, own: [] })).toBeDefined();
  });

  it('sends Travail alone', async () => {
    expect(await linkWritten([EMPTY], { work: PICASSO, own: [] })).toBeDefined();
  });

  it('sends a shortcut of their own alone', async () => {
    expect(
      await linkWritten([EMPTY], { own: [{ id: 'shortcut-1', name: 'Piscine', icon: 'sport', place: PICASSO }] })
    ).toBeDefined();
  });
});

describe('receiving a transfer', () => {
  it('gives the categories sent', async () => {
    expect(await receivedFrom(of({ lists: [], own: [], categories: ADDED }))).toStrictEqual<Received>({
      kind: 'transferred',
      transfer: { lists: [], shortcuts: { own: [] }, categories: ADDED }
    });
  });

  it('finds the places sent by their identifier', async () => {
    expect(await receivedFrom(of(LINK))).toStrictEqual<Received>({
      kind: 'transferred',
      transfer: {
        lists: [
          { name: 'Favoris', icon: 'heart', colour: '#D63A7A', places: [ORSAY], favourites: true },
          { name: 'Parcs', icon: 'tree', colour: '#1E8E3E', places: [PICASSO] }
        ],
        shortcuts: { home: ORSAY, work: PICASSO, own: [{ name: 'Piscine', icon: 'sport', place: PICASSO }] }
      }
    });
  });

  it('does not load the places of the app when every place is whole', async () => {
    expect(await receivedFrom(of({ lists: [], own: [] }), () => NEVER)).toStrictEqual<Received>({
      kind: 'transferred',
      transfer: { lists: [], shortcuts: { own: [] } }
    });
  });

  it('refuses a transfer with a place the app does not know', async () => {
    expect(await receivedFrom(of({ lists: [], own: [], home: { id: 'paris-0002' } }))).toStrictEqual<Received>({
      kind: 'incomplete',
      link: 'transfer'
    });
  });

  it('finds Maison sent by its identifier alone', async () => {
    expect(await receivedFrom(of({ lists: [], own: [], home: { id: 'paris-0003' } }))).toStrictEqual<Received>({
      kind: 'transferred',
      transfer: { lists: [], shortcuts: { home: ORSAY, own: [] } }
    });
  });

  it('fails on a place the app does not know', async () => {
    await expect(
      firstValueFrom(transferRead({ lists: [], own: [], work: { id: 'paris-0009' } }, () => of([ORSAY])))
    ).rejects.toThrow('A place of the link is unknown to the app.');
  });

  it('refuses a transfer that cannot be read', async () => {
    expect(await receivedFrom(throwError(() => new Error('Cut.')))).toStrictEqual<Received>({
      kind: 'incomplete',
      link: 'transfer'
    });
  });

  it('receives nothing from a page without a list or a transfer', async () => {
    expect(await receivedFrom(of(undefined))).toStrictEqual<Received>({ kind: 'none' });
  });
});
