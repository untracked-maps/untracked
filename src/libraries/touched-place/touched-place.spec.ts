import { describe, expect, it } from 'vitest';
import { touchedPlaceOf } from './touched-place';

describe('the place touched on the map', () => {
  it('is the id, the name and the point drawn', () => {
    expect(
      touchedPlaceOf({
        properties: { id: 'flore', name: 'Café de Flore' },
        geometry: { type: 'Point', coordinates: [2.3325, 48.8541] }
      })
    ).toEqual({ id: 'flore', name: 'Café de Flore', at: { longitude: 2.3325, latitude: 48.8541 } });
  });

  it('is none for a place drawn other than as a point', () => {
    expect(
      touchedPlaceOf({
        properties: { id: 'flore', name: 'Café de Flore' },
        geometry: {
          type: 'LineString',
          coordinates: [
            [2.3325, 48.8541],
            [2.3326, 48.8542]
          ]
        }
      })
    ).toBeUndefined();
  });

  it('is none for a point without a longitude', () => {
    expect(
      touchedPlaceOf({
        properties: { id: 'flore', name: 'Café de Flore' },
        geometry: { type: 'Point', coordinates: ['2', 48.8541] }
      })
    ).toBeUndefined();
  });

  it('is none for a point without a latitude', () => {
    expect(
      touchedPlaceOf({ properties: { id: 'flore', name: 'Café de Flore' }, geometry: { type: 'Point', coordinates: [2.3325] } })
    ).toBeUndefined();
  });

  it('is none for a point whose coordinates are not a list', () => {
    expect(
      touchedPlaceOf({ properties: { id: 'flore', name: 'Café de Flore' }, geometry: { type: 'Point', coordinates: '2.3325' } })
    ).toBeUndefined();
  });
});
