import { m } from '#i18n/messages';
import { type CategoryChoice, isShown, MY_PLACES, type RowKey, rowOf } from '../../../../domain/categories';
import { normalised } from '../../../../domain/text';
import { nameIn } from '../../../../ui/components/category-names.presenter';
import { categoriesOf, GROUP_KEYS, type GroupKey } from '../../domain/category-groups';

type ShownRow = {
  readonly category: RowKey;
  readonly name: string;
  readonly hideable: boolean;
  readonly first: boolean;
  readonly last: boolean;
};

type HiddenRow = {
  readonly category: RowKey;
  readonly name: string;
};

type GroupLink = {
  readonly text: string;
  readonly label: string;
};

type GroupOfRows = {
  readonly group: GroupKey;
  readonly title: string;
  readonly hidden: readonly HiddenRow[];
  readonly showsAll: boolean;
  readonly link: GroupLink;
};

const GROUP_NAMES: Readonly<Record<GroupKey, () => string>> = {
  'food-and-drink': m.customise_categories_group_food_and_drink,
  groceries: m.customise_categories_group_groceries,
  shops: m.customise_categories_group_shops,
  services: m.customise_categories_group_services,
  'health-and-animals': m.customise_categories_group_health_and_animals,
  'culture-and-outings': m.customise_categories_group_culture_and_outings,
  'sport-and-outdoors': m.customise_categories_group_sport_and_outdoors,
  'getting-around': m.customise_categories_group_getting_around
};

const groupNameOf = (group: GroupKey): string => GROUP_NAMES[group]();

const shownRowsOf = (choice: CategoryChoice): readonly ShownRow[] => {
  const row = rowOf(choice);
  return row.map(({ category }, index) => ({
    category,
    name: nameIn(choice)(category),
    hideable: category !== MY_PLACES,
    first: index === 0,
    last: index === row.length - 1
  }));
};

const hiddenIn = (choice: CategoryChoice): readonly RowKey[] =>
  choice.filter((customised) => !isShown(customised)).map(({ category }) => category);

const hiddenRowsOf = (choice: CategoryChoice, categories: readonly RowKey[]): readonly HiddenRow[] => {
  const hidden = hiddenIn(choice);
  return categories
    .filter((category) => hidden.includes(category))
    .map((category) => ({ category, name: nameIn(choice)(category) }));
};

const linkOf = (title: string, showsAll: boolean): GroupLink =>
  showsAll
    ? { text: m.customise_categories_show_all(), label: m.customise_categories_show_group({ group: title }) }
    : { text: m.customise_categories_hide_all(), label: m.customise_categories_hide_group({ group: title }) };

const groupsOf = (choice: CategoryChoice): readonly GroupOfRows[] =>
  GROUP_KEYS.map((group) => {
    const hidden = hiddenRowsOf(choice, categoriesOf(group));
    const title = groupNameOf(group);
    const showsAll = hidden.length > 0;
    return { group, title, hidden, showsAll, link: linkOf(title, showsAll) };
  });

const foundIn = (choice: CategoryChoice, query: string): readonly HiddenRow[] | undefined => {
  const sought = normalised(query);
  return sought === ''
    ? undefined
    : hiddenRowsOf(choice, hiddenIn(choice)).filter(({ name }) => normalised(name).includes(sought));
};

const groupNoticeOf = (choice: CategoryChoice, group: GroupKey, shown: boolean): string => {
  const categories = categoriesOf(group);
  const moving = shown ? hiddenIn(choice) : rowOf(choice).map(({ category }) => category);
  const count = categories.filter((category) => moving.includes(category)).length;
  if (shown) {
    return count === 1 ? m.customise_categories_shown_one() : m.customise_categories_shown_many({ count });
  }
  return count === 1 ? m.customise_categories_hidden_one() : m.customise_categories_hidden_many({ count });
};

export { foundIn, groupNoticeOf, groupsOf, type HiddenRow, type ShownRow, shownRowsOf };
