import { afterEach, describe, expect, it } from 'vitest';
import { getLocale, overwriteGetLocale } from '#i18n/runtime';
import type { PlaceList, SavedPlace } from '../../../../domain/place-lists';
import { listName, listsNamed, placesCounted, toldText } from './list-names.presenter';

const PALAIS: SavedPlace = { id: 'palais', name: 'Grand Palais', coordinates: { longitude: 2.3125, latitude: 48.8661 } };
const FAVOURITES: PlaceList = { id: 'favourites', icon: 'heart', colour: '#D63A7A', places: [] };
const SUNDAY: PlaceList = { id: 'list-1', name: 'Restos du dimanche', icon: 'star', colour: '#E0862F', places: [] };

describe('the name of a list', () => {
  it('is Favoris for the first list', () => {
    expect(listName(FAVOURITES)).toBe('Favourites');
  });

  it('is the name the visitor gave', () => {
    expect(listName(SUNDAY)).toBe('Restos du dimanche');
  });
});

const ENGLISH = getLocale;

afterEach(() => {
  overwriteGetLocale(ENGLISH);
});

describe('the count of the places of a list', () => {
  it('reads no place in the plural in English', () => {
    expect(placesCounted(FAVOURITES)).toBe('0 places');
  });

  it('reads no place in the singular in French', () => {
    overwriteGetLocale(() => 'fr');
    expect(placesCounted(FAVOURITES)).toBe('0 lieu');
  });

  it('reads one place in the singular', () => {
    expect(placesCounted({ ...FAVOURITES, places: [PALAIS] })).toBe('1 place');
  });

  it('reads two places in the plural', () => {
    expect(placesCounted({ ...FAVOURITES, places: [PALAIS, PALAIS] })).toBe('2 places');
  });
});

describe('the lists that hold a place', () => {
  it('are named one after the other', () => {
    expect(listsNamed([FAVOURITES, SUNDAY])).toBe('In Favourites, Restos du dimanche');
  });
});

describe('what the visitor is told', () => {
  it('names the list the place was saved in', () => {
    expect(toldText({ kind: 'saved', list: FAVOURITES })).toBe('Saved to Favourites');
  });

  it('says the place left their places', () => {
    expect(toldText({ kind: 'left' })).toBe('Removed from My places');
  });

  it('says the list was made', () => {
    expect(toldText({ kind: 'made' })).toBe('List made');
  });
});
