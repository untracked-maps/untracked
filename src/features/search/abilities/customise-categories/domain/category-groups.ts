import type { CategoryKey } from '../../../domain/categories';

const GROUP_KEYS = [
  'food-and-drink',
  'groceries',
  'shops',
  'services',
  'health-and-animals',
  'culture-and-outings',
  'sport-and-outdoors',
  'getting-around'
] as const;

type GroupKey = (typeof GROUP_KEYS)[number];

const CATEGORY_GROUPS: Readonly<Record<GroupKey, readonly [CategoryKey, ...CategoryKey[]]>> = {
  'food-and-drink': ['restaurants', 'cafes', 'bars', 'fast-food', 'bakeries', 'ice-cream', 'chocolate', 'delis', 'nightclubs'],
  groceries: ['groceries', 'markets', 'greengrocers', 'cheese', 'butchers', 'wine'],
  shops: ['clothes', 'bookshops', 'newsagents', 'florists', 'diy', 'phones', 'toys', 'stationery', 'music'],
  services: [
    'cash-machines',
    'banks',
    'post-offices',
    'hairdressers',
    'beauty',
    'opticians',
    'laundries',
    'town-halls',
    'police',
    'coworking'
  ],
  'health-and-animals': ['pharmacies', 'doctors', 'hospitals', 'vets', 'pet-shops'],
  'culture-and-outings': ['museums', 'monuments', 'cinemas', 'theatres', 'libraries', 'places-of-worship', 'escape-games'],
  'sport-and-outdoors': ['parks', 'playgrounds', 'gyms', 'swimming-pools', 'cemeteries'],
  'getting-around': ['metro', 'bikes', 'fuel', 'charging', 'car-parks', 'toilets', 'drinking-water', 'hotels']
};

const categoriesOf = (group: GroupKey): readonly CategoryKey[] => CATEGORY_GROUPS[group];

const EDITABLE: readonly CategoryKey[] = GROUP_KEYS.flatMap(categoriesOf);

export { categoriesOf, EDITABLE, GROUP_KEYS, type GroupKey };
