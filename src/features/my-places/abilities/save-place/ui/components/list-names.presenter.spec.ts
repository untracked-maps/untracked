import { afterEach, describe, expect, it } from 'vitest';
import { getLocale, overwriteGetLocale } from '#i18n/runtime';
import type { PlaceList, SavedPlace } from '../../../../domain/place-lists';
import { listName, listsNamed, placesCounted, savedNamed, sharedName, toldNotice } from './list-names.presenter';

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

  it('come before the shortcuts that hold it', () => {
    expect(savedNamed([FAVOURITES], ['Shortcut “Home”', 'Shortcut “Foot”'])).toBe(
      'In Favourites · Shortcut “Home” · Shortcut “Foot”'
    );
  });

  it('are left out when none holds it', () => {
    expect(savedNamed([], ['Shortcut “Home”'])).toBe('Shortcut “Home”');
  });
});

describe('what the visitor is told', () => {
  it('names the list the place was saved in', () => {
    expect(toldNotice({ kind: 'saved', list: FAVOURITES })).toStrictEqual({ text: 'Saved to Favourites', undoable: true });
  });

  it('says the place left their places', () => {
    expect(toldNotice({ kind: 'left' }).text).toBe('Removed from My places');
  });

  it('says a place could not be saved on a full device', () => {
    expect(toldNotice({ kind: 'refused', place: true })).toStrictEqual({
      text: 'Storage full: place not saved',
      undoable: false
    });
  });

  it('says any other change could not be saved on a full device', () => {
    expect(toldNotice({ kind: 'refused', place: false }).text).toBe('Storage full: change not saved');
  });

  it('says the list was made', () => {
    expect(toldNotice({ kind: 'made' }).text).toBe('List made');
  });

  it('names the place taken out and its list', () => {
    expect(toldNotice({ kind: 'takenOut', list: SUNDAY, place: PALAIS }).text).toBe(
      '“Grand Palais” taken out of Restos du dimanche'
    );
  });

  it('names the list deleted', () => {
    expect(toldNotice({ kind: 'deleted', list: SUNDAY }).text).toBe('List “Restos du dimanche” deleted');
  });

  it('says a list no longer shows on the map, with nothing to undo', () => {
    expect(toldNotice({ kind: 'hidden', list: SUNDAY })).toStrictEqual({
      text: '“Restos du dimanche” no longer shows on the map.',
      undoable: false
    });
  });

  it('says a list shows on the map, with nothing to undo', () => {
    expect(toldNotice({ kind: 'shown', list: SUNDAY })).toStrictEqual({
      text: '“Restos du dimanche” shows on the map.',
      undoable: false
    });
  });

  it('names the list received, with nothing to undo, and opens it', () => {
    expect(toldNotice({ kind: 'received', list: SUNDAY })).toStrictEqual({
      text: 'List “Restos du dimanche” added to My places',
      undoable: false,
      opens: 'list-1'
    });
  });
});

describe('what the visitor is told after a transfer', () => {
  it('counts the places a transfer added, with nothing to undo', () => {
    expect(toldNotice({ kind: 'transferred', places: 12, updated: true })).toStrictEqual({
      text: '12 places added to My places',
      undoable: false,
      joined: true
    });
  });

  it('says one place a transfer added', () => {
    expect(toldNotice({ kind: 'transferred', places: 1, updated: true }).text).toBe('1 place added to My places');
  });

  it('says a transfer updated their places without a new place', () => {
    expect(toldNotice({ kind: 'transferred', places: 0, updated: true }).text).toBe('This device is up to date');
  });

  it('says a transfer found everything already there', () => {
    expect(toldNotice({ kind: 'transferred', places: 0, updated: false }).text).toBe('Everything was already there');
  });
});

describe('the name of a list received under a name already taken', () => {
  it('tells it was shared', () => {
    expect(sharedName('Restos du dimanche')).toBe('Restos du dimanche (shared)');
  });
});
