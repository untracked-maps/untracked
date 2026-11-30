import { describe, expect, it } from 'vitest';
import { pictogramPath, placeDotSvg } from './place-dot';

const UTENSILS = [
  'M7 3v7.5a2 2 0 0 0 1.5 1.9V21h1.6v-8.6a2 2 0 0 0 1.5-1.9V3h-1.3v6H9.6V3H8.4v6H7.7V3z',
  'M15.5 3c-1.6 0-2.6 2.6-2.6 5.6v4.2h2V21h1.6V3z'
].join('');

const DOT = 'M12 8.2a3.8 3.8 0 1 1 0 7.6 3.8 3.8 0 0 1 0-7.6z';

const WHITE = '#FFFFFF';

const ORANGE = '#E8742F';

const FOOD_DOT = [
  '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">',
  '<filter id="shadow" filterUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">',
  '<feDropShadow dx="0" dy="0.8" stdDeviation="1.5" flood-color="#000000" flood-opacity="0.28"/>',
  '</filter>',
  `<circle cx="12" cy="12" r="10.4" fill="${WHITE}" filter="url(#shadow)"/>`,
  `<circle cx="12" cy="12" r="9" fill="${ORANGE}"/>`,
  `<path transform="translate(6.375 6.375) scale(0.46875)" fill="${WHITE}" fill-rule="evenodd" d="${UTENSILS}"/>`,
  '</svg>'
].join('');

describe('a place dot', () => {
  it('draws a white pictogram on a disc of its colour, ringed in white over a shadow', () => {
    expect(placeDotSvg({ colour: ORANGE, pictogram: 'utensils' })).toBe(FOOD_DOT);
  });
});

describe('a pictogram', () => {
  it('is found by its name', () => {
    expect(pictogramPath('utensils')).toBe(UTENSILS);
  });

  it('falls back on the dot when its name is unknown', () => {
    expect(pictogramPath('unicorn')).toBe(DOT);
  });
});
