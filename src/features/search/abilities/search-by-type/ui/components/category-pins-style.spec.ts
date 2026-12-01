import { describe, expect, it } from 'vitest';
import type { Place } from '../../../../domain/place';
import { categoryPinsData, categoryPinsLayers, pinIconOf } from './category-pins-style';

const NOEL: Place = {
  fame: 2,
  coordinates: { latitude: 48.857, longitude: 2.354 },
  id: 'boulangerie-noel',
  kind: 'bakery',
  name: 'Boulangerie Noel',
  address: { houseNumber: '4', street: 'Rue Rambuteau', postalCode: '75004', addressLocality: 'Paris', addressCountry: 'FR' }
};

const [lightNames, lightPins] = categoryPinsLayers('bakeries', 'light');

const [darkNames] = categoryPinsLayers('hairdressers', 'dark');

describe('the pins of a category', () => {
  it('are a collection of points', () => {
    expect(categoryPinsData([NOEL])).toStrictEqual({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { id: 'boulangerie-noel', name: 'Boulangerie Noel', rank: 0 },
          geometry: { type: 'Point', coordinates: [2.354, 48.857] }
        }
      ]
    });
  });

  it('are drawn from their own source', () => {
    expect([lightNames?.source, lightPins?.source]).toStrictEqual(['category-pins', 'category-pins']);
  });

  it('draw the dot of the category', () => {
    expect(lightPins?.layout?.['icon-image']).toBe(pinIconOf('bakeries'));
  });

  it('draw the image named after their category', () => {
    expect(pinIconOf('hairdressers')).toBe('category-pin-hairdressers');
  });

  it('are larger than the dots of the map', () => {
    expect(lightPins?.layout?.['icon-size']).toBe(1.15);
  });

  it('all show, even when they overlap', () => {
    expect(lightPins?.layout?.['icon-allow-overlap']).toBe(true);
  });

  it('draw the first place of the list above the others', () => {
    expect(lightPins?.layout?.['symbol-sort-key']).toStrictEqual(['-', ['get', 'rank']]);
  });

  it('lie above their names', () => {
    expect([lightNames?.id, lightPins?.id]).toStrictEqual(['category-pin-names', 'category-pins']);
  });
});

describe('the names beside the pins', () => {
  it('name the first place of the list first', () => {
    expect(lightNames?.layout?.['symbol-sort-key']).toStrictEqual(['get', 'rank']);
  });

  it('write the names of the places', () => {
    expect(lightNames?.layout?.['text-field']).toStrictEqual(['get', 'name']);
  });

  it('stand on any side of their pin where they fit', () => {
    expect(lightNames?.layout?.['text-variable-anchor']).toStrictEqual(['left', 'right', 'top', 'bottom']);
  });

  it('are bold, 12.5 pixels high', () => {
    expect([lightNames?.layout?.['text-font'], lightNames?.layout?.['text-size']]).toStrictEqual([['Inter Bold'], 12.5]);
  });

  it('take the colour of the category, darkened, in the light theme', () => {
    expect(lightNames?.paint?.['text-color']).toBe('#b55a25');
  });

  it('take the colour of the category, lightened, in the dark theme', () => {
    expect(darkNames?.paint?.['text-color']).toBe('#cba2ca');
  });

  it('stand out on a white halo in the light theme', () => {
    expect(lightNames?.paint?.['text-halo-color']).toBe('#FFFFFF');
  });

  it('stand out on a dark halo in the dark theme', () => {
    expect(darkNames?.paint?.['text-halo-color']).toBe('rgba(22,24,28,0.9)');
  });
});
