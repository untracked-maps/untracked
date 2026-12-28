import { m } from '#i18n/messages';
import type { ListKey } from '../../../../domain/categories';
import { nameIn } from '../../../../ui/components/category-names.presenter';
import type { TableFilter } from '../../domain/list-filters';
import type { WallClock } from '../../domain/moments';
import type { NamedCategory } from '../../domain/named-category';
import { CRITERIA, whenTextOf } from './list-filters.presenter';

const DISHES: Readonly<Record<string, () => string>> = {
  italian: m.search_by_type_dish_italian,
  japanese: m.search_by_type_dish_japanese,
  chinese: m.search_by_type_dish_chinese,
  lebanese: m.search_by_type_dish_lebanese,
  indian: m.search_by_type_dish_indian,
  vietnamese: m.search_by_type_dish_vietnamese,
  thai: m.search_by_type_dish_thai,
  greek: m.search_by_type_dish_greek,
  mexican: m.search_by_type_dish_mexican,
  french: m.search_by_type_dish_french,
  vegan: m.search_by_type_dish_vegan
};

const isAbbreviation = (name: string): boolean => name === name.toLocaleUpperCase();

const lowered = (name: string): string =>
  isAbbreviation(name) ? name : `${name.charAt(0).toLocaleLowerCase()}${name.slice(1)}`;

const isGivenByTheApp = (name: string, category: ListKey): boolean => category !== 'named' && name === nameIn([])(category);

const casedIn = (title: string, name: string, category: ListKey): string =>
  isGivenByTheApp(name, category) && !title.startsWith(name) ? title.replace(name, lowered(name)) : title;

const dishNamed = (name: string, dish: string | undefined): string => {
  const plat = dish === undefined ? undefined : DISHES[dish]?.();
  return plat === undefined ? name : m.search_by_type_dish_named({ type: name, plat });
};

const servedOf = (name: string, dish: string | undefined, category: ListKey): string =>
  casedIn(dishNamed(name, dish), name, category);

const criterionOf =
  (accord: string) =>
  (filter: TableFilter): string =>
    filter === 'wheelchair' ? m.search_by_type_named_wheelchair({ accord }) : CRITERIA[filter]();

const askedTitleOf = (named: NamedCategory, name: string, clock: WallClock): string => {
  const accord = m.search_by_type_agreement({ type: named.category });
  const active = named.active ?? [];
  const criteria = active.filter((filter) => filter !== 'vegetarian').map(criterionOf(accord));
  const type = dishNamed(name, named.dish);
  const title = [
    active.includes('vegetarian') ? m.search_by_type_named_vegetarian({ accord, type }) : type,
    ...(named.when === undefined ? [] : [m.search_by_type_named_open({ accord, quand: whenTextOf(named.when, clock) })]),
    ...(criteria.length === 0 ? [] : [criteria.join(', ')])
  ].join(' ');
  return casedIn(title, name, named.category);
};

const askedDetailsOf = (named: NamedCategory, details: string): string =>
  named.when === undefined ? details : m.search_by_type_known_hours({ lieu: details });

export { askedDetailsOf, askedTitleOf, servedOf };
