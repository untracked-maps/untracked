import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { SavedPlace } from '../../../../domain/place-lists';
import type { ListLink } from '../../domain/share-list';
import { holdsLink } from './list-in-fragment';
import { linkRead, writtenLink } from './list-link';

const RODIN: SavedPlace = {
  id: 'N42',
  name: 'Musée Rodin',
  coordinates: { longitude: 2.3158, latitude: 48.8553 },
  kind: 'museum',
  address: { street: 'Rue de Varenne', houseNumber: '77', postalCode: '75007', addressLocality: 'Paris', addressCountry: 'FR' }
};

const MUSEUMS: ListLink = { name: 'Musées ✓', icon: 'book', colour: '#2A5BD7', places: [{ id: 'paris-0001' }, RODIN] };

const PAGE = 'https://example.org/fr#map=13/48.8566/2.3522';

const written = (link: ListLink = MUSEUMS): Promise<string> => firstValueFrom(writtenLink(PAGE)(link));

const fragmentOf = (url: string): string => url.split('#')[1] ?? '';

const read = (fragment: string): Promise<ListLink | undefined> => firstValueFrom(linkRead(fragment)());

const listValueOf = (url: string): string => new URLSearchParams(fragmentOf(url)).get('list') ?? '';

const linkOfBytes = async (raw: BlobPart): Promise<string> => {
  const bytes = new Uint8Array(
    await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()
  );
  return `list=${btoa(Array.from(bytes, (byte) => String.fromCodePoint(byte)).join(''))
    .replaceAll('+', '-')
    .replaceAll('/', '_')}`;
};

const linkOfJson = (json: unknown): Promise<string> => linkOfBytes(JSON.stringify(json));

const NOT_UTF8 = new Uint8Array([
  ...new TextEncoder().encode('{"@type":"ItemList","name":"'),
  0xff,
  ...new TextEncoder().encode('","icon":"book","colour":"#2A5BD7","itemListElement":[]}')
]);

const PLACE = { '@type': 'Place', identifier: 'paris-0001' };

const LIST = { '@type': 'ItemList', name: 'Musées', icon: 'book', colour: '#2A5BD7', itemListElement: [PLACE] };

const LIST_ON_PAGE = /^https:\/\/example\.org\/fr#list=[\w-]+$/u;

const LIST_ON_BARE_PAGE = /^https:\/\/example\.org\/#list=/u;

const URL_SIGNS = /^[\w-]+$/u;

describe('writing the link of a list', () => {
  it('replaces the view of the page with the list', async () => {
    expect(await written()).toMatch(LIST_ON_PAGE);
  });

  it('is written on a page without a fragment', async () => {
    expect(await firstValueFrom(writtenLink('https://example.org/')(MUSEUMS))).toMatch(LIST_ON_BARE_PAGE);
  });

  it('holds only signs a link keeps as they are', async () => {
    expect(listValueOf(await written({ ...MUSEUMS, name: '???>>>~~~ÿÿÿ' }))).toMatch(URL_SIGNS);
  });
});

describe('reading the link of a list', () => {
  it('is read back whole', async () => {
    expect(await read(fragmentOf(await written()))).toStrictEqual(MUSEUMS);
  });

  it('reads back a place without a type or an address', async () => {
    const place: SavedPlace = { id: 'N7', name: 'Café', coordinates: { longitude: 2.33, latitude: 48.85 } };
    expect((await read(fragmentOf(await written({ ...MUSEUMS, places: [place] }))))?.places).toStrictEqual([place]);
  });

  it('reads back the notes, of a place whole or not', async () => {
    const noted: ListLink = {
      ...MUSEUMS,
      places: [
        { id: 'paris-0001', note: 'Le soir' },
        { ...RODIN, note: 'Le jardin' }
      ]
    };
    expect(await read(fragmentOf(await written(noted)))).toStrictEqual(noted);
  });

  it('reads back an empty list', async () => {
    expect(await read(fragmentOf(await written({ ...MUSEUMS, places: [] })))).toStrictEqual({ ...MUSEUMS, places: [] });
  });
});

describe('a link of a list that gives a place twice', () => {
  it('is read with the place once', async () => {
    const orsay = { ...PLACE, identifier: 'paris-0002' };
    expect((await read(await linkOfJson({ ...LIST, itemListElement: [PLACE, orsay, PLACE] })))?.places).toStrictEqual([
      { id: 'paris-0001' },
      { id: 'paris-0002' }
    ]);
  });
});

describe('a link of a list with padding', () => {
  it('is read', async () => {
    expect((await read(await linkOfJson({ ...LIST, name: 'Musées ????>>>>' })))?.name).toBe('Musées ????>>>>');
  });
});

describe('a page', () => {
  it('reads nothing without a list', async () => {
    expect(await read('map=13/48.8566/2.3522')).toBeUndefined();
  });

  it('tells it holds a list', () => {
    expect(holdsLink('list=')).toBe(true);
  });

  it('tells it holds a transfer', () => {
    expect(holdsLink('transfer=')).toBe(true);
  });

  it('tells it holds neither a list nor a transfer', () => {
    expect(holdsLink('map=13/48.8566/2.3522')).toBe(false);
  });
});

describe('a link of a list cut or garbled', () => {
  it('is refused when it is cut on the way', async () => {
    const value = listValueOf(await written());
    await expect(read(`list=${value.slice(0, value.length - 3)}`)).rejects.toThrow();
  });

  it('is refused when it is not written in base 64', async () => {
    await expect(read('list=%%%')).rejects.toThrow();
  });
});

describe('a link of a list', () => {
  it.each([
    ['another type', { ...LIST, '@type': 'Place' }],
    ['no name', { ...LIST, name: 7 }],
    ['an empty name', { ...LIST, name: '  ' }],
    ['another pictogram', { ...LIST, icon: 'rocket' }],
    ['another colour', { ...LIST, colour: '#000000' }],
    ['a colour that is not a text', { ...LIST, colour: 7 }],
    ['no places', { ...LIST, itemListElement: {} }],
    ['a place of another type', { ...LIST, itemListElement: [{ ...PLACE, '@type': 'Thing' }] }],
    ['a place without an identifier', { ...LIST, itemListElement: [{ '@type': 'Place' }] }],
    ['a place without a position', { ...LIST, itemListElement: [{ ...PLACE, name: 'Louvre' }] }],
    ['a place without a name', { ...LIST, itemListElement: [{ ...PLACE, geo: { latitude: 48.8, longitude: 2.3 } }] }]
  ])('is refused with %s', async (_, json) => {
    await expect(read(await linkOfJson(json))).rejects.toThrow('The link is incomplete.');
  });

  it('is refused when it is not written in UTF-8', async () => {
    await expect(read(await linkOfBytes(NOT_UTF8))).rejects.toThrow();
  });

  it('is refused when it is not JSON', async () => {
    await expect(read(`list=${btoa('{')}`)).rejects.toThrow();
  });
});
