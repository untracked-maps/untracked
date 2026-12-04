import { describe, expect, it } from 'vitest';
import type { MyPlace } from '../../domain/show-my-places';
import { myPlaceImageOf, myPlaceSvg, myPlacesData, myPlacesLayers } from './my-places-style';

const PALAIS: MyPlace = {
  id: 'palais',
  name: 'Grand Palais',
  coordinates: { longitude: 2.3125, latitude: 48.8661 },
  listId: 'favourites',
  icon: 'heart',
  colour: '#D63A7A'
};

const [lightNames, lightSquares] = myPlacesLayers('light');

const [darkNames] = myPlacesLayers('dark');

const propertiesOf = (place: MyPlace, palette: 'light' | 'dark'): unknown =>
  myPlacesData([place], palette).features[0]?.properties;

describe('my places on the map', () => {
  it('are a collection of points', () => {
    expect(myPlacesData([PALAIS], 'light').features[0]?.geometry).toStrictEqual({
      type: 'Point',
      coordinates: [2.3125, 48.8661]
    });
  });

  it('carry their identifier, their name and the image of their list', () => {
    expect(propertiesOf(PALAIS, 'light')).toStrictEqual({
      id: 'palais',
      name: 'Grand Palais',
      image: 'my-place-heart-D63A7A',
      nameColour: '#a72d5f'
    });
  });

  it('name in the colour of their list, lightened, in the dark theme', () => {
    expect(propertiesOf({ ...PALAIS, colour: '#2A5BD7' }, 'dark')).toHaveProperty('nameColour', '#8aa5e9');
  });

  it('are drawn from their own source', () => {
    expect([lightNames?.source, lightSquares?.source]).toStrictEqual(['my-places', 'my-places']);
  });

  it('draw the image of each place', () => {
    expect(lightSquares?.layout?.['icon-image']).toStrictEqual(['get', 'image']);
  });

  it('all show, even when they overlap', () => {
    expect(lightSquares?.layout?.['icon-allow-overlap']).toBe(true);
  });

  it('lie above their names', () => {
    expect([lightNames?.id, lightSquares?.id]).toStrictEqual(['my-place-names', 'my-places']);
  });
});

describe('the square of one of my places', () => {
  it('is named after the pictogram and the colour of its list', () => {
    expect(myPlaceImageOf({ icon: 'star', colour: '#E0862F' })).toBe('my-place-star-E0862F');
  });

  it('is drawn in the colour of its list', () => {
    expect(myPlaceSvg({ icon: 'star', colour: '#E0862F' })).toContain('#E0862F');
  });

  it('has very rounded corners', () => {
    expect(myPlaceSvg({ icon: 'star', colour: '#E0862F' })).toContain('rx="5"');
  });
});

describe('the names of my places', () => {
  it('show from zoom 14', () => {
    expect(lightNames?.minzoom).toBe(14);
  });

  it('write each name in bold, 12.5 pixels high, on any side of its square', () => {
    expect(lightNames?.layout).toStrictEqual({
      'text-field': ['get', 'name'],
      'text-font': ['Inter Bold'],
      'text-size': 12.5,
      'text-max-width': 8,
      'text-variable-anchor': ['left', 'right', 'top', 'bottom'],
      'text-radial-offset': 1.2,
      'text-justify': 'auto'
    });
  });

  it('take the colour of each place on a white halo in the light theme', () => {
    expect(lightNames?.paint).toStrictEqual({
      'text-color': ['get', 'nameColour'],
      'text-halo-color': '#FFFFFF',
      'text-halo-width': 1.8
    });
  });

  it('stand out on a dark halo in the dark theme', () => {
    expect(darkNames?.paint?.['text-halo-color']).toBe('rgba(22,24,28,0.9)');
  });
});
