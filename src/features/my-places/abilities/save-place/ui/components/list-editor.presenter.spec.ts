import { describe, expect, it } from 'vitest';
import type { PlaceList, SavedPlace } from '../../../../domain/place-lists';
import { colourChoices, deletionText, iconChoices, renameRefusal } from './list-editor.presenter';

const LOUVRE: SavedPlace = { id: 'louvre', name: 'Louvre', coordinates: { longitude: 2.3376, latitude: 48.8606 } };
const FAVOURITES: PlaceList = { id: 'favourites', icon: 'heart', colour: '#D63A7A', places: [] };
const MUSEUMS: PlaceList = { id: 'list-1', name: 'Musées', icon: 'star', colour: '#E0862F', places: [LOUVRE, LOUVRE] };

describe('the choices of a look', () => {
  it('name the ten pictograms', () => {
    expect(iconChoices().map(({ label }) => label)).toStrictEqual([
      'Heart',
      'Flag',
      'Star',
      'Cutlery',
      'Cup',
      'Bed',
      'Tree',
      'Bag',
      'Ticket',
      'Book'
    ]);
  });

  it('name the eight colours', () => {
    expect(colourChoices().map(({ label }) => label)).toStrictEqual([
      'Pink',
      'Orange',
      'Blue',
      'Green',
      'Purple',
      'Teal',
      'Ochre',
      'Slate grey'
    ]);
  });
});

describe('the deletion of a list', () => {
  it('says its places leave my places unless another list holds them', () => {
    expect(deletionText(MUSEUMS)).toBe('Its 2 places will leave My places too, except those in another list.');
  });

  it('says its only place leaves my places unless another list holds it', () => {
    expect(deletionText({ ...MUSEUMS, places: [LOUVRE] })).toBe(
      'Its place will leave My places too, unless it is in another list.'
    );
  });

  it('says an empty list holds no place', () => {
    expect(deletionText(FAVOURITES)).toBe('It holds no place.');
  });
});

describe('a new name of a list', () => {
  it('may be its own in another case', () => {
    expect(renameRefusal([{ list: MUSEUMS }], MUSEUMS, 'MUSÉES', 'Favourites')).toBeUndefined();
  });

  it('is refused when another list bears it', () => {
    expect(renameRefusal([{ list: MUSEUMS }, { list: FAVOURITES }], MUSEUMS, 'favourites', 'Favourites')).toBe(
      'A list already bears this name.'
    );
  });
});
