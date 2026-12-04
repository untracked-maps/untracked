import type { PlaceKind } from './place';

const CATEGORY_KEYS = [
  'restaurants',
  'cafes',
  'bars',
  'fast-food',
  'bakeries',
  'ice-cream',
  'chocolate',
  'delis',
  'nightclubs',
  'groceries',
  'markets',
  'greengrocers',
  'cheese',
  'butchers',
  'wine',
  'clothes',
  'bookshops',
  'newsagents',
  'florists',
  'diy',
  'phones',
  'toys',
  'stationery',
  'music',
  'cash-machines',
  'banks',
  'post-offices',
  'hairdressers',
  'beauty',
  'opticians',
  'laundries',
  'town-halls',
  'police',
  'coworking',
  'pharmacies',
  'doctors',
  'hospitals',
  'vets',
  'pet-shops',
  'museums',
  'monuments',
  'cinemas',
  'theatres',
  'libraries',
  'places-of-worship',
  'escape-games',
  'parks',
  'playgrounds',
  'gyms',
  'swimming-pools',
  'cemeteries',
  'metro',
  'bikes',
  'fuel',
  'charging',
  'car-parks',
  'toilets',
  'drinking-water',
  'hotels'
] as const;

type CategoryKey = (typeof CATEGORY_KEYS)[number];

const MY_PLACES = 'my-places';

type RowKey = CategoryKey | typeof MY_PLACES;

type ListKey = CategoryKey | 'named';

const ROW_KEYS: readonly RowKey[] = [MY_PLACES, ...CATEGORY_KEYS];

const CATEGORIES: Readonly<Record<CategoryKey, readonly [PlaceKind, ...PlaceKind[]]>> = {
  restaurants: ['restaurant'],
  cafes: ['cafe'],
  bars: ['bar'],
  'fast-food': ['fast-food'],
  bakeries: ['bakery'],
  'ice-cream': ['ice-cream'],
  chocolate: ['chocolate'],
  delis: ['deli'],
  nightclubs: ['nightclub'],
  groceries: ['supermarket'],
  markets: ['marketplace'],
  greengrocers: ['greengrocer'],
  cheese: ['cheese'],
  butchers: ['butcher'],
  wine: ['wine'],
  clothes: ['clothes', 'department-store'],
  bookshops: ['bookshop'],
  newsagents: ['newsagent'],
  florists: ['florist'],
  diy: ['diy'],
  phones: ['mobile-phone'],
  toys: ['toys'],
  stationery: ['stationery'],
  music: ['music'],
  'cash-machines': ['atm'],
  banks: ['bank'],
  'post-offices': ['post-office'],
  hairdressers: ['hairdresser'],
  beauty: ['beauty-salon'],
  opticians: ['optician'],
  laundries: ['laundry'],
  'town-halls': ['townhall'],
  police: ['police'],
  coworking: ['coworking'],
  pharmacies: ['pharmacy'],
  doctors: ['doctor'],
  hospitals: ['hospital'],
  vets: ['veterinary'],
  'pet-shops': ['pet-shop'],
  museums: ['museum'],
  monuments: ['monument', 'attraction'],
  cinemas: ['cinema'],
  theatres: ['theatre'],
  libraries: ['library'],
  'places-of-worship': ['place-of-worship'],
  'escape-games': ['escape-game'],
  parks: ['park', 'garden'],
  playgrounds: ['playground'],
  gyms: ['fitness-centre'],
  'swimming-pools': ['swimming-pool'],
  cemeteries: ['cemetery'],
  metro: ['station'],
  bikes: ['bicycle'],
  fuel: ['fuel'],
  charging: ['charging-station'],
  'car-parks': ['parking'],
  toilets: ['toilets'],
  'drinking-water': ['drinking-water'],
  hotels: ['hotel']
};

const kindsOf = (category: CategoryKey): readonly PlaceKind[] => CATEGORIES[category];

const CHIPS: readonly RowKey[] = [MY_PLACES, 'restaurants', 'cafes', 'metro', 'pharmacies'];

type CustomisedCategory = {
  readonly category: RowKey;
  readonly name?: string;
  readonly hidden?: true;
};

type CategoryChoice = readonly CustomisedCategory[];

const isShown = ({ hidden }: CustomisedCategory): boolean => hidden !== true;

const rowOf = (choice: CategoryChoice): readonly CustomisedCategory[] => choice.filter(isShown);

const nameGivenIn = (choice: CategoryChoice, category: RowKey): string | undefined =>
  choice.find((customised) => customised.category === category)?.name;

export {
  CATEGORY_KEYS,
  type CategoryChoice,
  type CategoryKey,
  CHIPS,
  type CustomisedCategory,
  isShown,
  kindsOf,
  type ListKey,
  MY_PLACES,
  nameGivenIn,
  ROW_KEYS,
  type RowKey,
  rowOf
};
