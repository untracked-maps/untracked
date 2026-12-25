import { describe, expect, it } from 'vitest';
import { basemapPalettes } from './colours';
import { fonts } from './fonts';
import { metroIcon } from './sprite';
import { stationLayers } from './stations';

const LIGHT = basemapPalettes.light;

const DARK = basemapPalettes.dark;

const layerOf = (id: string, palette = LIGHT): unknown => stationLayers(palette).find((layer) => layer.id === id);

describe('station layers', () => {
  it('marks metro, train and RER stations of the OpenMapTiles points of interest', () => {
    expect(layerOf('station')).toHaveProperty('filter', [
      'all',
      ['==', ['get', 'class'], 'railway'],
      ['match', ['get', 'subclass'], ['subway', 'station', 'halt'], true, false]
    ]);
  });

  it('shows stations from zoom 13', () => {
    expect(layerOf('station')).toHaveProperty('minzoom', 13);
  });

  it('marks stations with the metro icon of the sprite', () => {
    expect(layerOf('station')).toHaveProperty(['layout', 'icon-image'], metroIcon);
  });

  it('names stations from zoom 14.5', () => {
    expect(layerOf('station-name')).toHaveProperty('minzoom', 14.5);
  });

  it('names the stations it marks, and no other', () => {
    expect(layerOf('station-name')).toHaveProperty('filter', stationLayers(LIGHT)[1]?.filter);
  });

  it('writes station names in Inter SemiBold', () => {
    expect(layerOf('station-name')).toHaveProperty(['layout', 'text-font'], fonts.semibold);
  });

  it('writes station names in the colour of the palette', () => {
    expect(layerOf('station-name', DARK)).toHaveProperty(['paint', 'text-color'], DARK.stationLabel);
  });
});
