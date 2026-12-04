import { PLACE_KINDS, type PlaceKind } from '../../../../domain/place';

type OsmTag = readonly [key: string, value: string];

const OSM_TAGS: Readonly<Record<PlaceKind, OsmTag>> = {
  atm: ['amenity', 'atm'],
  attraction: ['tourism', 'attraction'],
  bakery: ['shop', 'bakery'],
  bank: ['amenity', 'bank'],
  bar: ['amenity', 'bar'],
  'beauty-salon': ['shop', 'beauty'],
  bicycle: ['shop', 'bicycle'],
  bookshop: ['shop', 'books'],
  butcher: ['shop', 'butcher'],
  cafe: ['amenity', 'cafe'],
  cemetery: ['landuse', 'cemetery'],
  'charging-station': ['amenity', 'charging_station'],
  cheese: ['shop', 'cheese'],
  chocolate: ['shop', 'chocolate'],
  cinema: ['amenity', 'cinema'],
  clothes: ['shop', 'clothes'],
  coworking: ['amenity', 'coworking_space'],
  deli: ['shop', 'deli'],
  'department-store': ['shop', 'department_store'],
  diy: ['shop', 'doityourself'],
  doctor: ['amenity', 'doctors'],
  'drinking-water': ['amenity', 'drinking_water'],
  'escape-game': ['leisure', 'escape_game'],
  'fast-food': ['amenity', 'fast_food'],
  'fitness-centre': ['leisure', 'fitness_centre'],
  florist: ['shop', 'florist'],
  fuel: ['amenity', 'fuel'],
  garden: ['leisure', 'garden'],
  greengrocer: ['shop', 'greengrocer'],
  hairdresser: ['shop', 'hairdresser'],
  hospital: ['amenity', 'hospital'],
  hotel: ['tourism', 'hotel'],
  'ice-cream': ['amenity', 'ice_cream'],
  laundry: ['shop', 'laundry'],
  library: ['amenity', 'library'],
  marketplace: ['amenity', 'marketplace'],
  'mobile-phone': ['shop', 'mobile_phone'],
  monument: ['historic', 'monument'],
  museum: ['tourism', 'museum'],
  music: ['shop', 'musical_instrument'],
  newsagent: ['shop', 'newsagent'],
  nightclub: ['amenity', 'nightclub'],
  optician: ['shop', 'optician'],
  park: ['leisure', 'park'],
  parking: ['amenity', 'parking'],
  'pet-shop': ['shop', 'pet'],
  pharmacy: ['amenity', 'pharmacy'],
  'place-of-worship': ['amenity', 'place_of_worship'],
  playground: ['leisure', 'playground'],
  police: ['amenity', 'police'],
  'post-office': ['amenity', 'post_office'],
  restaurant: ['amenity', 'restaurant'],
  school: ['amenity', 'school'],
  station: ['railway', 'station'],
  stationery: ['shop', 'stationery'],
  supermarket: ['shop', 'supermarket'],
  'swimming-pool': ['leisure', 'swimming_pool'],
  theatre: ['amenity', 'theatre'],
  toilets: ['amenity', 'toilets'],
  townhall: ['amenity', 'townhall'],
  toys: ['shop', 'toys'],
  veterinary: ['amenity', 'veterinary'],
  wine: ['shop', 'wine']
};

const TAG_KINDS: ReadonlyMap<string, PlaceKind> = new Map(
  PLACE_KINDS.map((kind): readonly [string, PlaceKind] => [OSM_TAGS[kind].join('='), kind])
);

const osmTagOf = (kind: PlaceKind): OsmTag => OSM_TAGS[kind];

const kindTagged = (key: string, value: string): PlaceKind | undefined => TAG_KINDS.get(`${key}=${value}`);

export { kindTagged, type OsmTag, osmTagOf };
