import { describe, expect, it } from 'vitest';
import { PLACE_KINDS } from '../../../../domain/place';
import { kindTagged, osmTagOf } from './osm-kinds';

describe('the kinds of places as OpenStreetMap tags them', () => {
  it.each(PLACE_KINDS)('reads back the kind %s from its tag', (kind) => {
    expect(kindTagged(...osmTagOf(kind))).toBe(kind);
  });

  it('knows no kind for another tag', () => {
    expect(kindTagged('tourism', 'zoo')).toBeUndefined();
  });

  it('tags each kind as OpenStreetMap does', () => {
    expect(PLACE_KINDS.map((kind) => `${kind} ${osmTagOf(kind).join('=')}`)).toEqual([
      'atm amenity=atm',
      'attraction tourism=attraction',
      'bakery shop=bakery',
      'bank amenity=bank',
      'bar amenity=bar',
      'beauty-salon shop=beauty',
      'bicycle shop=bicycle',
      'bookshop shop=books',
      'butcher shop=butcher',
      'cafe amenity=cafe',
      'cemetery landuse=cemetery',
      'charging-station amenity=charging_station',
      'cheese shop=cheese',
      'chocolate shop=chocolate',
      'cinema amenity=cinema',
      'clothes shop=clothes',
      'coworking amenity=coworking_space',
      'deli shop=deli',
      'department-store shop=department_store',
      'diy shop=doityourself',
      'doctor amenity=doctors',
      'drinking-water amenity=drinking_water',
      'escape-game leisure=escape_game',
      'fast-food amenity=fast_food',
      'fitness-centre leisure=fitness_centre',
      'florist shop=florist',
      'fuel amenity=fuel',
      'garden leisure=garden',
      'greengrocer shop=greengrocer',
      'hairdresser shop=hairdresser',
      'hospital amenity=hospital',
      'hotel tourism=hotel',
      'ice-cream amenity=ice_cream',
      'laundry shop=laundry',
      'library amenity=library',
      'marketplace amenity=marketplace',
      'mobile-phone shop=mobile_phone',
      'monument historic=monument',
      'museum tourism=museum',
      'music shop=musical_instrument',
      'newsagent shop=newsagent',
      'nightclub amenity=nightclub',
      'optician shop=optician',
      'park leisure=park',
      'parking amenity=parking',
      'pet-shop shop=pet',
      'pharmacy amenity=pharmacy',
      'place-of-worship amenity=place_of_worship',
      'playground leisure=playground',
      'police amenity=police',
      'post-office amenity=post_office',
      'restaurant amenity=restaurant',
      'school amenity=school',
      'station railway=station',
      'stationery shop=stationery',
      'supermarket shop=supermarket',
      'swimming-pool leisure=swimming_pool',
      'theatre amenity=theatre',
      'toilets amenity=toilets',
      'townhall amenity=townhall',
      'toys shop=toys',
      'veterinary amenity=veterinary',
      'wine shop=wine'
    ]);
  });
});
