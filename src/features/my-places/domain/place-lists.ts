type PostalAddress = {
  readonly houseNumber?: string;
  readonly street?: string;
  readonly postalCode: string;
  readonly addressLocality: string;
  readonly addressCountry: string;
};

type Coordinates = {
  readonly longitude: number;
  readonly latitude: number;
};

type SavedPlace = {
  readonly id: string;
  readonly name: string;
  readonly coordinates: Coordinates;
  readonly kind?: string;
  readonly address?: PostalAddress;
  readonly note?: string;
};

const LIST_ICONS = ['heart', 'flag', 'star', 'utensils', 'cup', 'bed', 'tree', 'bag', 'ticket', 'book'] as const;

type ListIcon = (typeof LIST_ICONS)[number];

type PlaceList = {
  readonly id: string;
  readonly name?: string;
  readonly icon: ListIcon;
  readonly colour: string;
  readonly places: readonly SavedPlace[];
  readonly used?: number;
  readonly addedOn?: string;
  readonly openedOn?: string;
  readonly hidden?: true;
};

type PlaceLists = readonly PlaceList[];

type SharedList = Pick<PlaceList, 'icon' | 'colour' | 'places'> & {
  readonly name: string;
};

const FAVOURITES = 'favourites';

const LIST_PREFIX = 'list-';

const LIST_COLOURS = ['#D63A7A', '#E0862F', '#2A5BD7', '#1E8E3E', '#7A4FC4', '#0E8A94', '#C7972B', '#5F6B7A'] as const;

const FIRST_LISTS: PlaceLists = [{ id: FAVOURITES, icon: 'heart', colour: LIST_COLOURS[0], places: [] }];

const NO_ARTICLE = /^(?:l'|les |le |la |the )/u;

const COMBINING_MARKS = /\p{M}/gu;

const SAME_SPOT_IN_METRES = 50;

const EARTH_RADIUS_IN_METRES = 6_371_000;

const HALF_TURN_IN_DEGREES = 180;

const RADIANS_PER_DEGREE = Math.PI / HALF_TURN_IN_DEGREES;

const folded = (name: string): string =>
  name.normalize('NFD').replace(COMBINING_MARKS, '').replaceAll('’', "'").toLowerCase().trim().replace(NO_ARTICLE, '');

const metresBetween = (from: Coordinates, to: Coordinates): number => {
  const northward = (to.latitude - from.latitude) * RADIANS_PER_DEGREE;
  const eastward = (to.longitude - from.longitude) * RADIANS_PER_DEGREE * Math.cos(from.latitude * RADIANS_PER_DEGREE);
  return EARTH_RADIUS_IN_METRES * Math.hypot(eastward, northward);
};

const isSpotShared = (one: SavedPlace, other: SavedPlace): boolean =>
  metresBetween(one.coordinates, other.coordinates) < SAME_SPOT_IN_METRES;

const isSamePlace =
  (place: SavedPlace) =>
  (other: SavedPlace): boolean =>
    other.id === place.id || (folded(other.name) === folded(place.name) && isSpotShared(other, place));

const eachOnce = <One extends Pick<SavedPlace, 'id'>>(all: readonly One[]): readonly One[] =>
  [...Map.groupBy(all, ({ id }) => id).values()].flatMap((same) => same.slice(0, 1));

const holds =
  (place: SavedPlace) =>
  ({ places }: PlaceList): boolean =>
    places.some(isSamePlace(place));

const listsHolding = (lists: PlaceLists, place: SavedPlace): PlaceLists => lists.filter(holds(place));

const addressOf = ({ houseNumber, street, postalCode, addressLocality, addressCountry }: PostalAddress): PostalAddress => ({
  ...(houseNumber === undefined ? {} : { houseNumber }),
  ...(street === undefined ? {} : { street }),
  postalCode,
  addressLocality,
  addressCountry
});

const savedOf = ({ id, name, coordinates: { longitude, latitude }, kind, address, note }: SavedPlace): SavedPlace => ({
  id,
  name,
  coordinates: { longitude, latitude },
  ...(kind === undefined ? {} : { kind }),
  ...(address === undefined ? {} : { address: addressOf(address) }),
  ...(note === undefined ? {} : { note })
});

const isNamed =
  (name: string, favouritesName: string) =>
  (list: PlaceList): boolean =>
    (list.name ?? favouritesName).toLocaleLowerCase() === name.toLocaleLowerCase();

export {
  type Coordinates,
  eachOnce,
  FAVOURITES,
  FIRST_LISTS,
  folded,
  holds,
  isNamed,
  isSamePlace,
  isSpotShared,
  LIST_COLOURS,
  LIST_ICONS,
  LIST_PREFIX,
  type ListIcon,
  listsHolding,
  metresBetween,
  type PlaceList,
  type PlaceLists,
  type PostalAddress,
  type SavedPlace,
  type SharedList,
  savedOf
};
