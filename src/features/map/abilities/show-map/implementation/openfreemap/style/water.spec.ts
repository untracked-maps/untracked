import { describe, expect, it } from 'vitest';
import { basemapPalettes } from './colours';
import { fonts } from './fonts';
import { waterLayers, waterNameLayers } from './water';

const LIGHT = basemapPalettes.light;

const DARK = basemapPalettes.dark;

describe('water layers', () => {
  it('fills water bodies before drawing waterways', () => {
    expect(waterLayers(LIGHT).map(({ id }) => id)).toStrictEqual(['water', 'waterway']);
  });

  it('draws waterways in the water colour', () => {
    expect(waterLayers(LIGHT)[1]).toHaveProperty(['paint', 'line-color'], LIGHT.water);
  });
});

describe('water name layers', () => {
  it('names the lakes and basins on their centre, the long ones and the rivers along their course', () => {
    expect(
      waterNameLayers(LIGHT).map(({ layout, ...layer }) => [layer['source-layer'], layer.filter, layout?.['symbol-placement']])
    ).toStrictEqual([
      ['water_name', ['==', ['geometry-type'], 'Point'], 'point'],
      ['water_name', ['==', ['geometry-type'], 'LineString'], 'line'],
      ['waterway', ['==', ['geometry-type'], 'LineString'], 'line']
    ]);
  });

  it('writes the names of the water in a font the map already loads', () => {
    expect(waterNameLayers(LIGHT)[0]).toHaveProperty(['layout', 'text-font'], fonts.medium);
  });

  it('writes the names of the water in the blue of the palette', () => {
    expect(waterNameLayers(DARK)[0]).toHaveProperty(['paint', 'text-color'], DARK.waterLabel);
  });
});
