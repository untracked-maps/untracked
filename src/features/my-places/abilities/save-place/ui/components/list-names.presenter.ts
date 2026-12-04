import { m } from '#i18n/messages';
import { getLocale } from '#i18n/runtime';
import type { PlaceList, PlaceLists } from '../../../../domain/place-lists';
import type { Told } from '../../domain/save-place';

const favouritesName = (): string => m.save_place_favourites();

const listName = (list: PlaceList): string => list.name ?? favouritesName();

const placesCounted = ({ places: { length } }: PlaceList): string =>
  new Intl.PluralRules(getLocale()).select(length) === 'one'
    ? m.save_place_count_one({ count: length })
    : m.save_place_count_many({ count: length });

const listsNamed = (lists: PlaceLists): string =>
  m.save_place_in_lists({
    lists: new Intl.ListFormat(getLocale(), { style: 'narrow', type: 'conjunction' }).format(lists.map(listName))
  });

const TOLD: Readonly<Record<Exclude<Told['kind'], 'saved'>, () => string>> = {
  left: m.save_place_left,
  made: m.my_places_list_made
};

const toldText = (told: Told): string =>
  told.kind === 'saved' ? m.save_place_saved_in({ list: listName(told.list) }) : TOLD[told.kind]();

export { favouritesName, listName, listsNamed, placesCounted, toldText };
