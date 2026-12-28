import { m } from '#i18n/messages';
import type { TableFilter } from '../../domain/list-filters';
import type { WallClock } from '../../domain/moments';
import type { NamedCategory } from '../../domain/named-category';
import { CRITERIA, capitalised, whenTextOf } from './list-filters.presenter';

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

const WORD_CAPITAL = /^\p{Lu}(?=\p{Ll})/u;

const insideSentence = (name: string): string => name.replace(WORD_CAPITAL, (capital) => capital.toLocaleLowerCase());

const dishNamed = (name: string, dish: string | undefined): string => {
  const plat = dish === undefined ? undefined : DISHES[dish]?.();
  return plat === undefined ? name : m.search_by_type_dish_named({ type: name, plat });
};

const servedOf = (name: string, dish: string | undefined): string => capitalised(dishNamed(insideSentence(name), dish));

const criterionOf =
  (accord: string) =>
  (filter: TableFilter): string =>
    filter === 'wheelchair' ? m.search_by_type_named_wheelchair({ accord }) : CRITERIA[filter]();

const askedTitleOf = (named: NamedCategory, name: string, clock: WallClock): string => {
  const accord = m.search_by_type_agreement({ type: named.category });
  const active = named.active ?? [];
  const criteria = active.filter((filter) => filter !== 'vegetarian').map(criterionOf(accord));
  const type = dishNamed(insideSentence(name), named.dish);
  const title = [
    active.includes('vegetarian') ? m.search_by_type_named_vegetarian({ accord, type }) : type,
    ...(named.when === undefined ? [] : [m.search_by_type_named_open({ accord, quand: whenTextOf(named.when, clock) })]),
    ...(criteria.length === 0 ? [] : [criteria.join(', ')])
  ].join(' ');
  return capitalised(title);
};

const askedDetailsOf = (named: NamedCategory, details: string): string =>
  named.when === undefined ? details : m.search_by_type_known_hours({ lieu: details });

export { askedDetailsOf, askedTitleOf, servedOf };
