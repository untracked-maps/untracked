import { FAVOURITES, type PlaceList, type PlaceLists } from '../../../domain/place-lists';

type LastDone = {
  readonly done: 'added' | 'opened';
  readonly daysAgo: number;
};

type ListInUse = {
  readonly list: PlaceList;
  readonly lastDone?: LastDone;
};

const LONGEST_AGO_IN_DAYS = 30;

const MILLISECONDS_PER_DAY = 86_400_000;

const dayNumberOf = (day: string): number => Date.parse(`${day}T00:00:00Z`) / MILLISECONDS_PER_DAY;

const daysAgo = (addedOn: string, today: string): number => Math.max(0, dayNumberOf(today) - dayNumberOf(addedOn));

const lastDoneOn = ({ addedOn, openedOn }: PlaceList): Pick<LastDone, 'done'> & { readonly on: string | undefined } =>
  openedOn === undefined ? { done: 'added', on: addedOn } : { done: 'opened', on: openedOn };

const inUseOn =
  (today: string) =>
  (list: PlaceList): ListInUse => {
    const { done, on } = lastDoneOn(list);
    const ago = on === undefined ? Number.POSITIVE_INFINITY : daysAgo(on, today);
    return ago > LONGEST_AGO_IN_DAYS ? { list } : { list, lastDone: { done, daysAgo: ago } };
  };

const isFavourites = ({ id }: PlaceList): boolean => id === FAVOURITES;

const useOf = ({ used }: PlaceList): number => used ?? 0;

const lastUsedFirst = (one: PlaceList, other: PlaceList): number => useOf(other) - useOf(one);

const listsInUse = (lists: PlaceLists, today: string): readonly ListInUse[] =>
  [...lists.filter(isFavourites), ...lists.filter((list) => !isFavourites(list)).toSorted(lastUsedFirst)].map(inUseOn(today));

const nextUseIn = (lists: PlaceLists): number => Math.max(0, ...lists.map(useOf)) + 1;

export { type ListInUse, listsInUse, nextUseIn };
