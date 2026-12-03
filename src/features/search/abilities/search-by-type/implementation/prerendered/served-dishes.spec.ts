import { describe, expect, it } from 'vitest';
import type { Place } from '../../../../domain/place';
import { servesDish } from './served-dishes';

const RESTAURANT: Place = {
  id: 'r',
  name: 'Chez Lou',
  kind: 'restaurant',
  address: { postalCode: '75011', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.38, latitude: 48.86 },
  fame: 0
};

describe('a dish', () => {
  it('is served by a restaurant of that cuisine', () => {
    expect(servesDish('italian')({ ...RESTAURANT, cuisine: 'italian' })).toBe(true);
  });

  it('is served by a restaurant of several cuisines', () => {
    expect(servesDish('pizza')({ ...RESTAURANT, cuisine: 'italian;pizza' })).toBe(true);
  });

  it('is not served by a restaurant of another cuisine', () => {
    expect(servesDish('italian')({ ...RESTAURANT, cuisine: 'french' })).toBe(false);
  });

  it('is not served by a restaurant that tells no cuisine', () => {
    expect(servesDish('italian')(RESTAURANT)).toBe(false);
  });

  it('is served by a restaurant whose diet says yes', () => {
    expect(servesDish('vegan')({ ...RESTAURANT, tags: { 'diet:vegan': 'yes' } })).toBe(true);
  });

  it('is served by a restaurant whose diet says only', () => {
    expect(servesDish('vegan')({ ...RESTAURANT, tags: { 'diet:vegan': 'only' } })).toBe(true);
  });

  it('is not served by a restaurant whose diet says no', () => {
    expect(servesDish('vegan')({ ...RESTAURANT, tags: { 'diet:vegan': 'no' } })).toBe(false);
  });
});
