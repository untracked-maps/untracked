import { defer, map, type Observable, of } from 'rxjs';
import { eachOnce, LIST_COLOURS, LIST_ICONS, type ListIcon } from '../../../../domain/place-lists';
import { fieldsOf, noteOf, placeOf } from '../../../../implementation/browser/stored-places';
import type { LinkedPlace } from '../../domain/linked-places';
import type { ListLink, ReadLink, WriteLink } from '../../domain/share-list';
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
        address: place.address,
        description: place.note
      }
    : { '@type': 'Place', identifier: place.id, description: place.note };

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
  throw new Error('The link is incomplete.');
};

const linkedOf = (value: unknown): LinkedPlace => {
  const { '@type': type, identifier, name, geo, additionalType: kind, address, description: note } = fieldsOf(value);
  if (type !== 'Place' || typeof identifier !== 'string') {
    return isIncomplete();
  }
  if (name === undefined && geo === undefined) {
    return { id: identifier, ...noteOf(note) };
  }
  const [place] = placeOf({ id: identifier, name, coordinates: geo, kind, address, note });
  return place ?? isIncomplete();
};

const listLinkOf = (value: unknown): ListLink => {
  const { '@type': type, name, icon, colour, itemListElement: items } = fieldsOf(value);
  return type === 'ItemList' &&
    typeof name === 'string' &&
    name.trim() !== '' &&
    isIcon(icon) &&
    typeof colour === 'string' &&
    COLOURS.has(colour) &&
    Array.isArray(items)
    ? { name, icon, colour, places: eachOnce(items.map(linkedOf)) }
    : isIncomplete();
};

const fragmentWritten = (page: string, key: string, value: Item): Observable<string> =>
  defer(() => compressed(JSON.stringify(value))).pipe(map((written) => `${page.replace(FRAGMENT, '')}#${key}=${written}`));

const fragmentRead = <Link>(fragment: string, key: string, linkOf: (value: unknown) => Link): Observable<Link | undefined> => {
  const value = new URLSearchParams(fragment).get(key);
  return value === null ? of(undefined) : defer(() => decompressed(value)).pipe(map((text) => linkOf(JSON.parse(text))));
};

const writtenLink =
  (page: string): WriteLink =>
  (link): Observable<string> =>
    fragmentWritten(page, LIST_KEY, itemListOf(link));

const linkRead =
  (fragment: string): ReadLink =>
  (): Observable<ListLink | undefined> =>
    fragmentRead(fragment, LIST_KEY, listLinkOf);

export {
  fragmentRead,
  fragmentWritten,
  type Item,
  isIncomplete,
  itemListOf,
  itemOf,
  linkedOf,
  linkRead,
  listLinkOf,
  writtenLink
};
