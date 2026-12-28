import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { SavedPlace } from '../../../../domain/place-lists';
import type { TransferLink } from '../../domain/transfer-places';
import { transferRead, writtenTransfer } from './transfer-link';

const RODIN: SavedPlace = { id: 'N42', name: 'Musée Rodin', coordinates: { longitude: 2.3158, latitude: 48.8553 } };

const TRANSFER: TransferLink = {
  lists: [
    { name: 'Favoris', icon: 'heart', colour: '#D63A7A', places: [{ id: 'paris-0001' }], favourites: true },
    { name: 'Musées', icon: 'book', colour: '#2A5BD7', places: [RODIN] }
  ],
  home: { id: 'paris-0001' },
  work: RODIN,
  own: [{ name: 'Foot', icon: 'sport', place: RODIN }],
  categories: [{ category: 'bakeries', name: 'Du pain' }, { category: 'parks' }]
};

const PLACE = { '@type': 'Place', identifier: 'paris-0001' };

const SHORTCUT = { '@type': 'ListItem', name: 'Foot', icon: 'sport', item: PLACE };

const LIST = { '@type': 'ItemList', name: 'Musées', icon: 'book', colour: '#2A5BD7', itemListElement: [PLACE] };

const TRANSFER_JSON = {
  '@type': 'ItemList',
  itemListElement: [LIST],
  shortcuts: { '@type': 'ItemList', itemListElement: [SHORTCUT] }
};

const TRANSFER_ON_PAGE = /^https:\/\/example\.org\/fr#transfer=[\w-]+$/u;

const written = (link: TransferLink = TRANSFER): Promise<string> =>
  firstValueFrom(writtenTransfer('https://example.org/fr#map=13/48.8566/2.3522')(link));

const read = (fragment: string): Promise<TransferLink | undefined> => firstValueFrom(transferRead(fragment)());

const fragmentOf = (url: string): string => url.split('#')[1] ?? '';

const linkOfJson = async (json: unknown): Promise<string> => {
  const bytes = new Uint8Array(
    await new Response(
      new Blob([JSON.stringify(json)]).stream().pipeThrough(new CompressionStream('deflate-raw'))
    ).arrayBuffer()
  );
  return `transfer=${btoa(Array.from(bytes, (byte) => String.fromCodePoint(byte)).join(''))
    .replaceAll('+', '-')
    .replaceAll('/', '_')}`;
};

describe('the link of a transfer', () => {
  it('replaces the view of the page with the transfer', async () => {
    expect(await written()).toMatch(TRANSFER_ON_PAGE);
  });

  it('is read back whole', async () => {
    expect(await read(fragmentOf(await written()))).toStrictEqual(TRANSFER);
  });

  it('is read back without a shortcut', async () => {
    expect(await read(fragmentOf(await written({ lists: [], own: [] })))).toStrictEqual({ lists: [], own: [] });
  });

  it('is not read from a page without a transfer', async () => {
    expect(await read('list=abc')).toBeUndefined();
  });

  it('is read with a shortcut of their own', async () => {
    expect((await read(await linkOfJson(TRANSFER_JSON)))?.own).toStrictEqual([
      { name: 'Foot', icon: 'sport', place: { id: 'paris-0001' } }
    ]);
  });

  it('reads once a place given twice in a list', async () => {
    const place = { '@type': 'Place', identifier: 'paris-0001' };
    expect(
      (await read(await linkOfJson({ ...TRANSFER_JSON, itemListElement: [{ ...LIST, itemListElement: [place, place] }] })))
        ?.lists[0]?.places
    ).toStrictEqual([{ id: 'paris-0001' }]);
  });

  it('reads the favourites by their identifier', async () => {
    expect(
      (await read(await linkOfJson({ ...TRANSFER_JSON, itemListElement: [{ ...LIST, identifier: 'favourites' }] })))?.lists
    ).toStrictEqual([{ name: 'Musées', icon: 'book', colour: '#2A5BD7', places: [{ id: 'paris-0001' }], favourites: true }]);
  });

  it.each([
    ['another type', { ...TRANSFER_JSON, '@type': 'Place' }],
    ['no lists', { ...TRANSFER_JSON, itemListElement: {} }],
    ['a list refused', { ...TRANSFER_JSON, itemListElement: [{ ...LIST, icon: 'rocket' }] }],
    ['no shortcuts', { '@type': 'ItemList', itemListElement: [] }],
    [
      'a shortcut of another type',
      { ...TRANSFER_JSON, shortcuts: { '@type': 'ItemList', itemListElement: [{ ...SHORTCUT, '@type': 'Thing' }] } }
    ],
    [
      'a shortcut without a name',
      { ...TRANSFER_JSON, shortcuts: { '@type': 'ItemList', itemListElement: [{ ...SHORTCUT, name: 7 }] } }
    ],
    [
      'a shortcut with an empty name',
      { ...TRANSFER_JSON, shortcuts: { '@type': 'ItemList', itemListElement: [{ ...SHORTCUT, name: ' ' }] } }
    ],
    [
      'a shortcut of another icon',
      { ...TRANSFER_JSON, shortcuts: { '@type': 'ItemList', itemListElement: [{ ...SHORTCUT, icon: 'rocket' }] } }
    ],
    [
      'a shortcut without a place',
      { ...TRANSFER_JSON, shortcuts: { '@type': 'ItemList', itemListElement: [{ ...SHORTCUT, item: {} }] } }
    ],
    [
      'Maison without a place',
      { ...TRANSFER_JSON, shortcuts: { '@type': 'ItemList', itemListElement: [{ '@type': 'ListItem', identifier: 'home' }] } }
    ]
  ])('is refused with %s', async (_, json) => {
    await expect(read(await linkOfJson(json))).rejects.toThrow('The link is incomplete.');
  });

  it('is refused when it is cut on the way', async () => {
    const value = new URLSearchParams(fragmentOf(await written())).get('transfer') ?? '';
    await expect(read(`transfer=${value.slice(0, value.length - 3)}`)).rejects.toThrow();
  });
});

describe('the categories in the link of a transfer', () => {
  it('are absent when none was added', async () => {
    expect(await read(fragmentOf(await written({ lists: [], own: [], categories: [] })))).toStrictEqual({ lists: [], own: [] });
  });

  it.each([
    ['of another type', { '@type': 'Thing', identifier: 'parks' }],
    ['without an identifier', { '@type': 'ListItem', name: 'Parcs' }]
  ])('are refused with one %s', async (_, category) => {
    const categories = { '@type': 'ItemList', itemListElement: [category] };
    await expect(read(await linkOfJson({ ...TRANSFER_JSON, categories }))).rejects.toThrow('The link is incomplete.');
  });
});
