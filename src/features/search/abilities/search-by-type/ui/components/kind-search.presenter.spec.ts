import { describe, expect, it } from 'vitest';
import type { Place } from '../../../../domain/place';
import type { KindSearch } from '../../domain/search-by-type';
import { addableIn, categoryShownOf, categoryToggled, dishOf, distanceOf, timetableOf, titleOf } from './kind-search.presenter';

const NARROW_SPACE = String.fromCodePoint(0x20_2f);

const METRES_PER_DEGREE_OF_LATITUDE = 110_540;

const placeNorth = (metres: number): Place => ({
  id: 'bakery',
  name: 'Boulangerie',
  kind: 'bakery',
  address: { postalCode: '75001', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.35, latitude: 48.85 + metres / METRES_PER_DEGREE_OF_LATITUDE },
  fame: 0
});

const FROM_THE_VISITOR: KindSearch = {
  status: 'found',
  category: 'bakeries',
  places: [placeNorth(0)],
  framed: true,
  position: { longitude: 2.35, latitude: 48.85 }
};

const away = (metres: number, locale = 'en'): string | undefined => distanceOf(FROM_THE_VISITOR, placeNorth(metres), locale);

describe('category shown by a search by type', () => {
  it('is the category searched', () => {
    expect(categoryShownOf({ status: 'searching', category: 'bakeries' })).toBe('bakeries');
  });

  it('is none while closed', () => {
    expect(categoryShownOf({ status: 'closed' })).toBeUndefined();
  });
});

describe('category toggled from a chip', () => {
  it('is the category of the chip when another one is shown', () => {
    expect(categoryToggled('cafes', 'bakeries')).toBe('bakeries');
  });

  it('is the category of the chip when none is shown', () => {
    expect(categoryToggled(undefined, 'bakeries')).toBe('bakeries');
  });

  it('is none when the chip of the category shown is pressed again', () => {
    expect(categoryToggled('bakeries', 'bakeries')).toBeUndefined();
  });
});

describe('distance of a place listed', () => {
  it('is in tens of metres', () => {
    expect(away(234)).toBe('230 m');
  });

  it('is 10 m at least', () => {
    expect(away(2)).toBe('10 m');
  });

  it('is in metres just under 950 m', () => {
    expect(away(940)).toBe('940 m');
  });

  it('is in kilometres with a tenth from 950 m', () => {
    expect(away(950)).toBe('1.0 km');
  });
});

describe('distance of a place listed, in kilometres', () => {
  it('is with a tenth just under 9.5 km', () => {
    expect(away(9499)).toBe('9.5 km');
  });

  it('is in whole kilometres from exactly 9.5 km', () => {
    expect(away(9500)).toBe('10 km');
  });

  it('is with a tenth well under 9.5 km', () => {
    expect(away(9400)).toBe('9.4 km');
  });

  it('is in whole kilometres from 9.5 km', () => {
    expect(away(12_300)).toBe('12 km');
  });

  it('is written in the language of the page', () => {
    expect(away(1240, 'fr')).toBe(`1,2${NARROW_SPACE}km`);
  });

  it('is not told without the position of the visitor', () => {
    expect(
      distanceOf({ status: 'found', category: 'bakeries', places: [placeNorth(0)], framed: true }, placeNorth(100), 'en')
    ).toBeUndefined();
  });

  it('is not told while the list is searched', () => {
    expect(distanceOf({ status: 'searching', category: 'bakeries' }, placeNorth(100), 'en')).toBeUndefined();
  });
});

describe('category that can be added to the row', () => {
  it('is a hidden category', () => {
    expect(addableIn([{ category: 'florists', hidden: true }], 'florists')).toBe(true);
  });

  it('is not a category of the row', () => {
    expect(addableIn([{ category: 'florists' }], 'florists')).toBe(false);
  });

  it('is not a category the visitor cannot choose', () => {
    expect(addableIn([{ category: 'florists', hidden: true }], 'metro')).toBe(false);
  });

  it('is found among the other categories of the choice', () => {
    expect(addableIn([{ category: 'restaurants' }, { category: 'florists', hidden: true }], 'florists')).toBe(true);
  });
});

describe('timetable of a place listed', () => {
  const Metro: KindSearch = {
    status: 'found',
    category: 'metro',
    places: [placeNorth(0)],
    framed: true,
    timetabled: ['bakery']
  };

  it('is told for a station whose departures are told', () => {
    expect(timetableOf(Metro, placeNorth(0))).toBe(true);
  });

  it('is not told for a station whose departures are not told', () => {
    expect(timetableOf({ ...Metro, timetabled: [] }, placeNorth(0))).toBe(false);
  });

  it('is unknown for a category without departures', () => {
    expect(timetableOf(FROM_THE_VISITOR, placeNorth(0))).toBeUndefined();
  });

  it('is unknown while the search goes on', () => {
    expect(timetableOf({ status: 'searching', category: 'metro' }, placeNorth(0))).toBeUndefined();
  });
});

describe('dish of a list', () => {
  it('is the dish asked', () => {
    expect(dishOf({ ...FROM_THE_VISITOR, dish: 'italian' })).toBe('italian');
  });

  it('is the dish asked when no place near serves it', () => {
    expect(dishOf({ status: 'none-near', category: 'restaurants', dish: 'greek' })).toBe('greek');
  });

  it('is none when none is asked', () => {
    expect(dishOf(FROM_THE_VISITOR)).toBeUndefined();
  });
});

describe('title of a list', () => {
  it('is the text entered for a name', () => {
    expect(titleOf({ ...FROM_THE_VISITOR, category: 'named', name: 'boulangerie garcia' }, [])).toBe('boulangerie garcia');
  });

  it('is the name of the category', () => {
    expect(titleOf(FROM_THE_VISITOR, [])).toBe('Bakeries');
  });

  it('is the name of the category being searched', () => {
    expect(titleOf({ status: 'searching', category: 'bakeries' }, [])).toBe('Bakeries');
  });

  it('is empty while closed', () => {
    expect(titleOf({ status: 'closed' }, [])).toBe('');
  });
});
