import { describe, expect, it } from 'vitest';
import type { SavedPlace } from '../../../domain/place-lists';
import { linkedOf, resolvedIn } from './linked-places';

const LOUVRE: SavedPlace = { id: 'louvre', name: 'Louvre', coordinates: { longitude: 2.3376, latitude: 48.8606 } };

const NOTED: SavedPlace = { ...LOUVRE, note: 'Le soir' };

describe('a place of the app in a link', () => {
  it('goes by its identifier with its note', () => {
    expect(linkedOf([LOUVRE])(NOTED)).toStrictEqual({ id: 'louvre', note: 'Le soir' });
  });

  it('goes by its identifier alone without a note', () => {
    expect(linkedOf([LOUVRE])(LOUVRE)).toStrictEqual({ id: 'louvre' });
  });

  it('comes back whole with its note', () => {
    expect(resolvedIn([LOUVRE])({ id: 'louvre', note: 'Le soir' })).toStrictEqual(NOTED);
  });
});
