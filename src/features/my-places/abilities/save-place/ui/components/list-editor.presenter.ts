import { m } from '#i18n/messages';
import { getLocale } from '#i18n/runtime';
import { LIST_COLOURS, LIST_ICONS, type ListIcon, type PlaceList } from '../../../../domain/place-lists';
import type { ListInUse } from '../../domain/lists-in-use';
import { refusalOf } from './my-places.presenter';

type Choice<T> = {
  readonly value: T;
  readonly label: string;
};

const ICON_NAMES: Readonly<Record<ListIcon, () => string>> = {
  heart: m.my_places_icon_heart,
  flag: m.my_places_icon_flag,
  star: m.my_places_icon_star,
  utensils: m.my_places_icon_utensils,
  cup: m.my_places_icon_cup,
  bed: m.my_places_icon_bed,
  tree: m.my_places_icon_tree,
  bag: m.my_places_icon_bag,
  ticket: m.my_places_icon_ticket,
  book: m.my_places_icon_book
};

const COLOUR_NAMES: Readonly<Record<(typeof LIST_COLOURS)[number], () => string>> = {
  '#D63A7A': m.my_places_colour_pink,
  '#E0862F': m.my_places_colour_orange,
  '#2A5BD7': m.my_places_colour_blue,
  '#1E8E3E': m.my_places_colour_green,
  '#7A4FC4': m.my_places_colour_purple,
  '#0E8A94': m.my_places_colour_teal,
  '#C7972B': m.my_places_colour_ochre,
  '#5F6B7A': m.my_places_colour_grey
};

const iconChoices = (): readonly Choice<ListIcon>[] => LIST_ICONS.map((value) => ({ value, label: ICON_NAMES[value]() }));

const colourChoices = (): readonly Choice<string>[] => LIST_COLOURS.map((value) => ({ value, label: COLOUR_NAMES[value]() }));

const deletionText = ({ places: { length } }: PlaceList): string => {
  if (length === 0) {
    return m.my_places_delete_empty();
  }
  return new Intl.PluralRules(getLocale()).select(length) === 'one'
    ? m.my_places_delete_detail_one()
    : m.my_places_delete_detail_many({ count: length });
};

const renameRefusal = (
  lists: readonly ListInUse[],
  list: PlaceList,
  typed: string,
  favouritesName: string
): string | undefined =>
  refusalOf(
    lists.filter((other) => other.list.id !== list.id),
    typed,
    favouritesName
  );

export { colourChoices, deletionText, iconChoices, renameRefusal };
