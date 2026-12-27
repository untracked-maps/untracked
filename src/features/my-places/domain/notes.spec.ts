import { describe, expect, it } from 'vitest';
import { noteIn, noteKeptFrom, notesKeptFrom, withNote } from './notes';
import type { PlaceList, SavedPlace } from './place-lists';

const LOUVRE: SavedPlace = { id: 'louvre', name: 'Louvre', coordinates: { longitude: 2.3376, latitude: 48.8606 } };
const ORSAY: SavedPlace = { id: 'orsay', name: 'Orsay', coordinates: { longitude: 2.3265, latitude: 48.86 } };
const NOTED: SavedPlace = { ...LOUVRE, note: 'Le soir' };
const FAVOURITES: PlaceList = { id: 'favourites', icon: 'heart', colour: '#D63A7A', places: [ORSAY, LOUVRE] };
const PARKS: PlaceList = { id: 'list-1', name: 'Parcs', icon: 'tree', colour: '#1E8E3E', places: [ORSAY] };

describe('the note written on a place', () => {
  it('loses the spaces around it', () => {
    expect(withNote(LOUVRE, '  Le soir\n')).toStrictEqual(NOTED);
  });

  it('is taken off when it is blank', () => {
    expect(withNote(NOTED, ' \n ')).toStrictEqual(LOUVRE);
  });

  it('has 4,000 characters at most', () => {
    expect(withNote(LOUVRE, 'a'.repeat(4001)).note).toHaveLength(4000);
  });

  it('does not end with the space where it was cut', () => {
    expect(withNote(LOUVRE, `${'a'.repeat(3999)} b`).note).toHaveLength(3999);
  });
});

describe('the note kept on a place', () => {
  it('is the first one known of the same place', () => {
    expect(noteKeptFrom([LOUVRE, NOTED, { ...LOUVRE, note: 'Le matin' }])({ ...LOUVRE, note: 'À midi' })).toStrictEqual(NOTED);
  });

  it('is its own when no note is known of it', () => {
    expect(noteKeptFrom([LOUVRE, { ...ORSAY, note: 'Le matin' }])(NOTED)).toBe(NOTED);
  });

  it('leaves as it is a place that already bears it', () => {
    expect(noteKeptFrom([{ ...NOTED }])(NOTED)).toBe(NOTED);
  });
});

describe('the notes kept in the lists', () => {
  it('are given to each place, the other lists left as they are', () => {
    expect(notesKeptFrom([NOTED])([FAVOURITES, PARKS])).toStrictEqual([{ ...FAVOURITES, places: [ORSAY, NOTED] }, PARKS]);
  });

  it('leave the very same lists when they change nothing', () => {
    const lists = [FAVOURITES, PARKS];
    expect(notesKeptFrom([])(lists)).toBe(lists);
  });
});

describe('the note of a place in the lists', () => {
  it('is found in any list', () => {
    expect(noteIn([PARKS, { ...FAVOURITES, places: [NOTED] }], LOUVRE)).toBe('Le soir');
  });

  it('is none when the lists hold none, whatever the place asked bears', () => {
    expect(noteIn([FAVOURITES], NOTED)).toBeUndefined();
  });
});
