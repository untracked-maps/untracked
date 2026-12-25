import { describe, expect, it } from 'vitest';
import type { Place } from '../../../domain/place';
import { bearsEveryWord } from './bearing';

const GARCIA: Place = {
  id: 'garcia',
  name: 'Boulangerie Garcia',
  kind: 'bakery',
  address: { postalCode: '75013', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.36, latitude: 48.83 },
  fame: 0
};

describe('a place bearing every word typed', () => {
  it('bears every significant word of the text', () => {
    expect(bearsEveryWord('boulangerie de garcia')(GARCIA)).toBe(true);
  });

  it('bears a word of another name', () => {
    expect(bearsEveryWord('garcia')({ ...GARCIA, name: 'Boulangerie', alternateName: ['Chez Garcia'] })).toBe(true);
  });

  it('bears an abbreviation spelt out', () => {
    expect(bearsEveryWord('bd garcia')({ ...GARCIA, name: 'Boulevard Garcia' })).toBe(true);
  });

  it('does not bear a word misspelt', () => {
    expect(bearsEveryWord('garcio')(GARCIA)).toBe(false);
  });

  it('does not bear the text when one word is missing', () => {
    expect(bearsEveryWord('boulangerie dupont')(GARCIA)).toBe(false);
  });

  it.each(['🍕', '%%%', 'Лувр', 'مقهى'])('does not bear a text without any word it can read: "%s"', (text) => {
    expect(bearsEveryWord(text)(GARCIA)).toBe(false);
  });
});
