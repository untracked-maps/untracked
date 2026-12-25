import { describe, expect, it } from 'vitest';
import { basemapPalettes } from './colours';
import { fonts } from './fonts';
import { placeLayers } from './places';
import { cityDotIcon } from './sprite';

const LIGHT = basemapPalettes.light;

describe('place layers', () => {
  it('names neighbourhoods, towns then cities', () => {
    expect(placeLayers(LIGHT).map(({ id }) => id)).toStrictEqual(['place-small', 'place-town', 'place-city']);
  });

  it('writes city names in Inter Bold', () => {
    expect(placeLayers(LIGHT)[2]).toHaveProperty(['layout', 'text-font'], fonts.bold);
  });

  it('places bigger cities first', () => {
    expect(placeLayers(LIGHT)[1]).toHaveProperty(['layout', 'symbol-sort-key'], ['coalesce', ['get', 'rank'], 99]);
  });

  it('enlarges capitals and the biggest cities', () => {
    expect(placeLayers(LIGHT)[2]).toHaveProperty(
      ['layout', 'text-size', 4],
      ['case', ['any', ['==', ['get', 'capital'], 2], ['<=', ['coalesce', ['get', 'rank'], 99], 3]], 13, 11]
    );
  });

  it.each([
    ['towns', 1],
    ['cities', 2]
  ])('marks %s with a dot beside their name before zoom 9.5', (_, layer) => {
    expect(placeLayers(LIGHT)[layer]).toHaveProperty(['layout', 'icon-image'], ['step', ['zoom'], cityDotIcon, 9.5, '']);
  });

  it('marks a town with a smaller dot than a city', () => {
    expect(placeLayers(LIGHT)[1]).toHaveProperty(['layout', 'icon-size'], 0.8);
  });

  it('centres town names on their place from zoom 9.5', () => {
    expect(placeLayers(LIGHT)[1]).toHaveProperty(['layout', 'text-anchor'], ['step', ['zoom'], 'left', 9.5, 'center']);
  });
});
