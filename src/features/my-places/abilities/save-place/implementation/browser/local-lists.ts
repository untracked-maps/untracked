import { defer, type Observable, of } from 'rxjs';
import {
  FAVOURITES,
  LIST_COLOURS,
  LIST_ICONS,
  LIST_PREFIX,
  type ListIcon,
  type PlaceList,
  type PlaceLists,
  type SavedPlace
} from '../../../../domain/place-lists';
import {
  fieldsOf,
  type PlaceStorage,
  parsed,
  placeOf,
  writtenElsewhere
} from '../../../../implementation/browser/stored-places';
import type { StoredLists, StoreLists } from '../../domain/save-place';
import { LISTS_KEY } from './kept-lists';

const LIST_NUMBER = /^[1-9][0-9]*$/u;

const ICONS: ReadonlySet<unknown> = new Set<ListIcon>(LIST_ICONS);

const COLOURS: ReadonlySet<unknown> = new Set<string>(LIST_COLOURS);

const isListId = (id: string): boolean =>
  id === FAVOURITES || (id.startsWith(LIST_PREFIX) && LIST_NUMBER.test(id.slice(LIST_PREFIX.length)));

const isIcon = (value: unknown): value is ListIcon => ICONS.has(value);

type LocalLists = {
  readonly storedLists: StoredLists;
  readonly storeLists: StoreLists;
};

const placesOf = (value: unknown): readonly SavedPlace[] => (Array.isArray(value) ? value.flatMap(placeOf) : []);

const isDay = (text: string): boolean => {
  const time = Date.parse(`${text}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().split('T')[0] === text;
};

const usedOf = (used: unknown): Partial<Pick<PlaceList, 'used'>> =>
  Number.isSafeInteger(used) && Number(used) > 0 ? { used: Number(used) } : {};

const dayOf = (day: unknown): readonly string[] => (typeof day === 'string' && isDay(day) ? [day] : []);

const datesOf = (addedOn: unknown, openedOn: unknown): Partial<Pick<PlaceList, 'addedOn' | 'openedOn'>> => {
  const [added] = dayOf(addedOn);
  const [opened] = dayOf(openedOn);
  return { ...(added === undefined ? {} : { addedOn: added }), ...(opened === undefined ? {} : { openedOn: opened }) };
};

const hiddenOf = (hidden: unknown): Partial<Pick<PlaceList, 'hidden'>> => (hidden === true ? { hidden } : {});

const listOf = (value: unknown): PlaceLists => {
  const { id, name, icon, colour, places, used, addedOn, openedOn, hidden } = fieldsOf(value);
  return typeof id === 'string' && isListId(id) && isIcon(icon) && typeof colour === 'string' && COLOURS.has(colour)
    ? [
        {
          id,
          ...(typeof name === 'string' ? { name } : {}),
          icon,
          colour,
          places: placesOf(places),
          ...usedOf(used),
          ...datesOf(addedOn, openedOn),
          ...hiddenOf(hidden)
        }
      ]
    : [];
};

const isFirstOf = (list: PlaceList, index: number, all: PlaceLists): boolean =>
  all.findIndex(({ id }) => id === list.id) === index;

const listsIn = (text: string | null): PlaceLists => {
  const value = parsed(text);
  return Array.isArray(value) ? value.flatMap(listOf).filter(isFirstOf) : [];
};

const localLists = (storage: PlaceStorage): LocalLists => ({
  storedLists: (): Observable<PlaceLists> => defer(() => of(listsIn(storage.getItem(LISTS_KEY)))),
  storeLists: (lists): Observable<void> =>
    defer(() => {
      storage.setItem(LISTS_KEY, JSON.stringify(lists));
      return of(undefined);
    })
});

const listsElsewhere = (host: EventTarget): Observable<unknown> => writtenElsewhere(host, LISTS_KEY);

export { listsElsewhere, localLists };
