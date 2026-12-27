import { filter, fromEvent, type Observable } from 'rxjs';
import { noteWritten } from '../../domain/notes';
import type { Coordinates, PostalAddress, SavedPlace } from '../../domain/place-lists';

type PlaceStorage = Pick<Storage, 'getItem' | 'setItem'>;

type Fields = Readonly<Record<string, unknown>>;

const fieldsOf = (value: unknown): Fields => Object.fromEntries(Object.entries(new Object(value)));

const LONGEST_LONGITUDE = 180;

const LONGEST_LATITUDE = 90;

const isWithin = (value: unknown, largest: number): value is number => typeof value === 'number' && Math.abs(value) <= largest;

const coordinatesOf = (value: unknown): readonly Coordinates[] => {
  const { longitude, latitude } = fieldsOf(value);
  return isWithin(longitude, LONGEST_LONGITUDE) && isWithin(latitude, LONGEST_LATITUDE) ? [{ longitude, latitude }] : [];
};

const kindOf = (kind: unknown): Pick<SavedPlace, 'kind'> => (typeof kind === 'string' ? { kind } : {});

const houseNumberOf = (houseNumber: unknown): Pick<PostalAddress, 'houseNumber'> =>
  typeof houseNumber === 'string' ? { houseNumber } : {};

const streetOf = (street: unknown): Pick<PostalAddress, 'street'> => (typeof street === 'string' ? { street } : {});

const addressOf = (value: unknown): Pick<SavedPlace, 'address'> => {
  const { houseNumber, street, postalCode, addressLocality, addressCountry } = fieldsOf(value);
  return typeof postalCode === 'string' && typeof addressLocality === 'string' && typeof addressCountry === 'string'
    ? {
        address: {
          ...houseNumberOf(houseNumber),
          ...streetOf(street),
          postalCode,
          addressLocality,
          addressCountry
        }
      }
    : {};
};

const noteOf = (note: unknown): Pick<SavedPlace, 'note'> => (typeof note === 'string' ? noteWritten(note) : {});

const placeOf = (value: unknown): readonly SavedPlace[] => {
  const { id, name, coordinates, kind, address, note } = fieldsOf(value);
  const [read] = coordinatesOf(coordinates);
  return typeof id === 'string' && typeof name === 'string' && read !== undefined
    ? [{ id, name, coordinates: read, ...kindOf(kind), ...addressOf(address), ...noteOf(note) }]
    : [];
};

const parsed = (text: string | null): unknown => {
  try {
    return JSON.parse(String(text));
  } catch {
    return {};
  }
};

const writtenElsewhere = (host: EventTarget, key: string): Observable<unknown> =>
  fromEvent<StorageEvent>(host, 'storage').pipe(filter(({ key: written }) => written === key || written === null));

export { fieldsOf, noteOf, type PlaceStorage, parsed, placeOf, writtenElsewhere };
