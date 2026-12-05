import { defer, map, type Observable, of } from 'rxjs';
import { LIST_COLOURS, LIST_ICONS, type ListIcon } from '../../../../domain/place-lists';
import { fieldsOf, placeOf } from '../../../../implementation/browser/stored-places';
import type { LinkedPlace, ListLink, ReadLink, WriteLink } from '../../domain/share-list';
import { LIST_KEY } from './list-in-fragment';

const FORMAT = 'deflate-raw';

const FRAGMENT = /#.*/u;

const ICONS: ReadonlySet<unknown> = new Set<ListIcon>(LIST_ICONS);

const COLOURS: ReadonlySet<unknown> = new Set<string>(LIST_COLOURS);

const isIcon = (value: unknown): value is ListIcon => ICONS.has(value);

type Item = Readonly<Record<string, unknown>>;

const itemOf = (place: LinkedPlace): Item =>
  'coordinates' in place
    ? {
        '@type': 'Place',
        identifier: place.id,
        name: place.name,
        geo: { latitude: place.coordinates.latitude, longitude: place.coordinates.longitude },
        additionalType: place.kind,
        address: place.address
      }
    : { '@type': 'Place', identifier: place.id };

const itemListOf = ({ name, icon, colour, places }: ListLink): Item => ({
  '@type': 'ItemList',
  name,
  icon,
  colour,
  itemListElement: places.map(itemOf)
});

const bytesThrough = async (
  bytes: Uint8Array<ArrayBuffer>,
  stream: CompressionStream | DecompressionStream
): Promise<Uint8Array<ArrayBuffer>> =>
  new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

const textOfBytes = (bytes: Uint8Array): string => Array.from(bytes, (byte) => String.fromCodePoint(byte)).join('');

const bytesOfText = (text: string): Uint8Array<ArrayBuffer> => Uint8Array.from(text, (sign) => sign.charCodeAt(0));

const compressed = async (text: string): Promise<string> =>
  btoa(textOfBytes(await bytesThrough(new TextEncoder().encode(text), new CompressionStream(FORMAT))))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');

const decompressed = async (value: string): Promise<string> =>
  new TextDecoder('utf-8', { fatal: true }).decode(
    await bytesThrough(bytesOfText(atob(value.replaceAll('-', '+').replaceAll('_', '/'))), new DecompressionStream(FORMAT))
  );

const isIncomplete = (): never => {
  throw new Error('The link of the list is incomplete.');
};

const linkedOf = (value: unknown): LinkedPlace => {
  const { '@type': type, identifier, name, geo, additionalType: kind, address } = fieldsOf(value);
  if (type !== 'Place' || typeof identifier !== 'string') {
    return isIncomplete();
  }
  if (name === undefined && geo === undefined) {
    return { id: identifier };
  }
  const [place] = placeOf({ id: identifier, name, coordinates: geo, kind, address });
  return place ?? isIncomplete();
};

const linkOf = (value: unknown): ListLink => {
  const { '@type': type, name, icon, colour, itemListElement: items } = fieldsOf(value);
  return type === 'ItemList' &&
    typeof name === 'string' &&
    name.trim() !== '' &&
    isIcon(icon) &&
    typeof colour === 'string' &&
    COLOURS.has(colour) &&
    Array.isArray(items)
    ? { name, icon, colour, places: items.map(linkedOf) }
    : isIncomplete();
};

const writtenLink =
  (page: string): WriteLink =>
  (link): Observable<string> =>
    defer(() => compressed(JSON.stringify(itemListOf(link)))).pipe(
      map((value) => `${page.replace(FRAGMENT, '')}#${LIST_KEY}=${value}`)
    );

const linkRead =
  (fragment: string): ReadLink =>
  (): Observable<ListLink | undefined> => {
    const value = new URLSearchParams(fragment).get(LIST_KEY);
    return value === null
      ? of(undefined)
      : defer(() => decompressed(value)).pipe(map((text): ListLink => linkOf(JSON.parse(text))));
  };

export { linkRead, writtenLink };
