import { describe, expect, it } from 'vitest';
import type { Itinerary } from '../../domain/itinerary';
import { routeLayers } from './route-layers';
import { loadRouteLayers } from './route-overlay';

const ROUTE: Itinerary = {
  departure: new Date(0),
  arrival: new Date(0),
  distance: 900,
  legs: [
    {
      mode: 'walk',
      path: [
        { longitude: 2.33, latitude: 48.86 },
        { longitude: 2.34, latitude: 48.86 }
      ]
    }
  ]
};

describe('the layers of the route, loaded on demand', () => {
  it('are those of the route', async () => {
    expect(await loadRouteLayers([{ chosen: ROUTE, others: [] }, 'dark'])).toEqual(
      await routeLayers({ chosen: ROUTE, others: [] }, 'dark')
    );
  });

  it('are none without a route', async () => {
    expect(await loadRouteLayers([undefined, 'light'])).toEqual({ sources: {}, layers: [] });
  });
});
