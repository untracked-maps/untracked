import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec';
import { firstValueFrom, NEVER, type Observable, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { BikeLane } from '../../domain/show-bike-lanes';
import { loadBikeLanesLayers } from './bike-lanes-overlay';
import { type BikeLanesLayers, type BikeLanesPalette, bikeLanesLayers } from './bike-lanes-style';

const layersIn = (palette: BikeLanesPalette, lanes: Observable<readonly BikeLane[]> = NEVER): BikeLanesLayers =>
  bikeLanesLayers({ palette, lanes, basemapSource: 'streets' });

const styleOf = (palette: BikeLanesPalette): Parameters<typeof validateStyleMin>[0] => {
  const { sources, layers } = layersIn(palette);
  return {
    version: 8,
    sources: { streets: { type: 'vector', url: 'https://example.org/tiles.json' }, ...sources },
    layers: [...layers]
  };
};

const TRACK_WIDTH = [11, 1.2, 14, 2, 18, 5];

const LANE_WIDTH = [11, 1, 14, 1.6, 18, 4];

const DASHED_WIDTH = [11, 1, 14, 1.4, 18, 3.5];

const widths = (stops: readonly number[]): readonly unknown[] => ['interpolate', ['linear'], ['zoom'], ...stops];

const TRACK = { cap: 'round', dashes: undefined, width: widths(TRACK_WIDTH) };

const DASHED = { cap: 'butt', dashes: [2, 1.5], width: widths(DASHED_WIDTH) };

describe('bike lanes layers', () => {
  it.each([['light'], ['dark']] as const)('make a valid MapLibre style in the %s palette', (palette) => {
    expect(validateStyleMin(styleOf(palette))).toStrictEqual([]);
  });

  it('draw more kinds of bike lane as the visitor comes closer, the tracks on top', () => {
    expect(
      layersIn('light').layers.map(({ id, minzoom, layout, paint }) => ({
        id,
        from: minzoom,
        cap: layout?.['line-cap'],
        dashes: paint?.['line-dasharray'],
        width: paint?.['line-width']
      }))
    ).toStrictEqual([
      { id: 'basemap-bike-tracks', from: 13, ...TRACK },
      { id: 'idfm-bike-lanes-shared', from: 15.5, ...DASHED },
      { id: 'idfm-bike-lanes-contraflow', from: 13, ...DASHED },
      { id: 'idfm-bike-lanes-lane', from: 11, cap: 'round', dashes: undefined, width: widths(LANE_WIDTH) },
      { id: 'idfm-bike-lanes-track', from: 11, ...TRACK }
    ]);
  });

  it.each([
    ['light', ['#1c8b3c', '#3fa35c', '#3fa35c', '#6cc07a', '#1c8b3c']],
    ['dark', ['#5ad17f', '#5ad17f', '#5ad17f', '#8ee0a6', '#5ad17f']]
  ] as const)('have their colours in the %s palette', (palette, colours) => {
    expect(layersIn(palette).layers.map(({ paint }) => paint?.['line-color'])).toStrictEqual(colours);
  });

  it('round the joints of every line', () => {
    expect(new Set(layersIn('light').layers.map(({ layout }) => layout?.['line-join']))).toStrictEqual(new Set(['round']));
  });

  it('take the separate tracks from the basemap', () => {
    expect(layersIn('light').layers[0]).toMatchObject({
      source: 'streets',
      'source-layer': 'transportation',
      filter: ['==', ['get', 'subclass'], 'cycleway']
    });
  });

  it('draw each kind of bike lane in its own layer', () => {
    expect(
      layersIn('light')
        .layers.slice(1)
        .map(({ source, filter }) => ({ source, filter }))
    ).toStrictEqual(
      ['shared', 'contraflow', 'lane', 'track'].map((kind) => ({
        source: 'idfm-bike-lanes',
        filter: ['==', ['get', 'kind'], kind]
      }))
    );
  });

  it('are loaded when the bike lanes are first shown', async () => {
    const { layers } = await loadBikeLanesLayers({ palette: 'dark', lanes: NEVER, basemapSource: 'streets' });

    expect(layers).toStrictEqual(layersIn('dark').layers);
  });
});

describe('bike lanes data', () => {
  it('start empty', () => {
    expect(layersIn('light').sources).toStrictEqual({
      'idfm-bike-lanes': { type: 'geojson', data: { type: 'FeatureCollection', features: [] } }
    });
  });

  it('take in the bike lanes as they come', async () => {
    const path = [
      [2.31, 48.86],
      [2.32, 48.87]
    ] as const;
    const { updates } = layersIn('light', of([{ kind: 'lane', path }]));

    expect(await firstValueFrom(updates['idfm-bike-lanes'] ?? NEVER)).toStrictEqual({
      type: 'FeatureCollection',
      features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: path }, properties: { kind: 'lane' } }]
    });
  });
});
