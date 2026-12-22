import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec';
import { firstValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { BikeStation } from '../../domain/show-bike-stations';
import { bikeStationsLayers } from './bike-stations-style';

const RIVOLI: BikeStation = {
  id: 'rivoli',
  name: 'Rivoli',
  at: { longitude: 2.36, latitude: 48.855 },
  renting: true,
  vehicles: 5
};

const { sources, layers, pictures, updates } = bikeStationsLayers(of([RIVOLI, { ...RIVOLI, id: 'closed', renting: false }]));

const HAS_BIKES = ['>', ['get', 'bikes'], 0];

describe('the bike stations on the map', () => {
  it('make a valid MapLibre style', () => {
    expect(validateStyleMin({ version: 8, glyphs: 'https://e.org/{fontstack}/{range}', sources, layers: [...layers] })).toEqual(
      []
    );
  });

  it('start with no station', () => {
    expect(sources).toEqual({ 'bike-stations': { type: 'geojson', data: { type: 'FeatureCollection', features: [] } } });
  });

  it('write the bikes to take at each station, where it is', async () => {
    const point = { type: 'Point', coordinates: [2.36, 48.855] };
    expect(await firstValueFrom(updates['bike-stations'] ?? of(undefined))).toEqual({
      type: 'FeatureCollection',
      features: [
        { type: 'Feature', geometry: point, properties: { id: 'rivoli', bikes: 5 } },
        { type: 'Feature', geometry: point, properties: { id: 'closed', bikes: 0 } }
      ]
    });
  });

  it('are green with their number in white, or grey with a dark 0, edged in white', () => {
    expect(layers.map(({ paint }) => paint)).toEqual([
      {
        'icon-color': ['case', HAS_BIKES, '#1c7a36', '#8a8f98'],
        'icon-halo-color': '#ffffff',
        'icon-halo-width': 1.5,
        'text-color': ['case', HAS_BIKES, '#ffffff', '#1b1b1f']
      }
    ]);
  });

  it('keep the station with the most bikes where two would overlap', () => {
    expect(layers.map(({ id, type, source, layout }) => ({ id, type, source, layout }))).toEqual([
      {
        id: 'bike-stations',
        type: 'symbol',
        source: 'bike-stations',
        layout: {
          'symbol-sort-key': ['-', ['get', 'bikes']],
          'icon-image': 'badge-circle',
          'icon-padding': 0,
          'text-field': ['to-string', ['get', 'bikes']],
          'text-font': ['Inter Bold'],
          'text-size': 11,
          'text-padding': 0
        }
      }
    ]);
  });

  it('bring the picture of their badge', () => {
    expect(pictures['badge-circle']).toMatchObject({ width: 28, height: 28 });
  });
});
