import type { Coordinates } from '../../../../domain/place-lists';
import { fieldsOf } from '../../../../implementation/browser/stored-places';
import type { GooglePlace } from '../../domain/google-places';
import type { GoogleList, ShortcutKind, Takeout } from '../../domain/import-places';
import { linked } from './google-links';

type TakeoutEntry = { readonly name: string; readonly text: string };

type ParseRows = (text: string) => readonly (readonly string[])[];

type Noted = Pick<GooglePlace, 'note'>;

const URL_COLUMN = 2;

const CSV = '.csv';

const MAPS_FOLDER = 'Maps';

const JSON_EXTENSION = '.json';

const REVIEW_FIELDS: readonly string[] = ['five_star_rating_published', 'review_text_published'];

const FAVOURITES_NAMES: readonly string[] = ['adresses favorites', 'favorite places', 'favourite places'];

const SHORTCUT_LABELS: ReadonlyMap<string, ShortcutKind> = new Map([
  ['domicile', 'home'],
  ['home', 'home'],
  ['maison', 'home'],
  ['travail', 'work'],
  ['work', 'work'],
  ['bureau', 'work']
]);

const NOTHING: Takeout = { lists: [], starred: [], labelled: [] };

const textOf = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;

const notedOf = (written: string | undefined): Noted => {
  const note = textOf(written);
  return note === undefined ? {} : { note };
};

const placeOf = (name: string | undefined, coordinates: Coordinates | undefined, noted: Noted): readonly GooglePlace[] => {
  if (coordinates !== undefined) {
    return [{ ...(name === undefined ? {} : { name }), coordinates, ...noted }];
  }
  return name === undefined ? [] : [{ name, ...noted }];
};

const rowPlace = ([title, note, link]: readonly string[]): readonly GooglePlace[] =>
  placeOf(textOf(title), linked(String(link)).coordinates, notedOf(note));

const baseName = (path: string): string => path.slice(path.lastIndexOf('/') + 1, -CSV.length);

const listNamed = (name: string, places: readonly GooglePlace[]): GoogleList =>
  FAVOURITES_NAMES.includes(name.toLocaleLowerCase()) ? { name, places, favourites: true } : { name, places };

const isList = ({ name }: TakeoutEntry, header: readonly string[] | undefined): boolean =>
  !name.split('/').includes(MAPS_FOLDER) && header?.[URL_COLUMN]?.trim().toUpperCase() === 'URL';

const listRead = (entry: TakeoutEntry, parseRows: ParseRows): Takeout => {
  const [header, ...rows] = parseRows(entry.text);
  return isList(entry, header) ? { ...NOTHING, lists: [listNamed(baseName(entry.name), rows.flatMap(rowPlace))] } : NOTHING;
};

const geometryOf = (geometry: unknown): Coordinates | undefined => {
  const pair: unknown = fieldsOf(geometry)['coordinates'];
  const [longitude, latitude]: readonly unknown[] = [pair].flat();
  return typeof longitude === 'number' && typeof latitude === 'number' && (longitude !== 0 || latitude !== 0)
    ? { longitude, latitude }
    : undefined;
};

const starredRead = (url: string, properties: Readonly<Record<string, unknown>>, geometry: unknown): Takeout => {
  const location = fieldsOf(properties['location']);
  const link = linked(url);
  const coordinates = geometryOf(geometry) ?? link.coordinates;
  const name = textOf(location['name']) ?? textOf(location['address']) ?? link.searched;
  return { ...NOTHING, starred: placeOf(name, coordinates, {}) };
};

const labelRead = (label: string, properties: Readonly<Record<string, unknown>>, geometry: unknown): Takeout => {
  const shortcut = SHORTCUT_LABELS.get(label.toLocaleLowerCase());
  return shortcut === undefined
    ? NOTHING
    : {
        ...NOTHING,
        labelled: placeOf(textOf(properties['address']) ?? label, geometryOf(geometry), {}).map((place) => ({
          shortcut,
          place
        }))
      };
};

const featureRead = (feature: unknown): Takeout => {
  const { properties: value, geometry } = fieldsOf(feature);
  const properties = fieldsOf(value);
  const url = textOf(properties['google_maps_url']);
  const label = textOf(properties['name']);
  if (REVIEW_FIELDS.some((field) => field in properties)) {
    return NOTHING;
  }
  if (url !== undefined) {
    return starredRead(url, properties, geometry);
  }
  return label === undefined ? NOTHING : labelRead(label, properties, geometry);
};

const merged = (one: Takeout, other: Takeout): Takeout => ({
  lists: [...one.lists, ...other.lists],
  starred: [...one.starred, ...other.starred],
  labelled: [...one.labelled, ...other.labelled]
});

const jsonOf = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
};

const collectionRead = ({ text }: TakeoutEntry): Takeout => {
  const { type, features } = fieldsOf(jsonOf(text));
  return type === 'FeatureCollection' && Array.isArray(features) ? features.map(featureRead).reduce(merged, NOTHING) : NOTHING;
};

const entryRead =
  (parseRows: ParseRows) =>
  (entry: TakeoutEntry): Takeout => {
    const name = entry.name.toLowerCase();
    if (name.endsWith(CSV)) {
      return listRead(entry, parseRows);
    }
    return name.endsWith(JSON_EXTENSION) ? collectionRead(entry) : NOTHING;
  };

const takeoutOf = (entries: readonly TakeoutEntry[], parseRows: ParseRows): Takeout =>
  entries.map(entryRead(parseRows)).reduce(merged, NOTHING);

const isTakeoutEntry = (name: string): boolean =>
  [CSV, JSON_EXTENSION].some((extension) => name.toLowerCase().endsWith(extension));

export { isTakeoutEntry, type ParseRows, type TakeoutEntry, takeoutOf };
