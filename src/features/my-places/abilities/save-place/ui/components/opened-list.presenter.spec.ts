import { describe, expect, it } from 'vitest';
import type { PlaceList, SavedPlace } from '../../../../domain/place-lists';
import { orderText } from './opened-list.presenter';

const LOUVRE: SavedPlace = { id: 'louvre', name: 'Louvre', coordinates: { longitude: 2.3376, latitude: 48.8606 } };
const FAVOURITES: PlaceList = { id: 'favourites', icon: 'heart', colour: '#D63A7A', places: [] };
const MUSEUMS: PlaceList = { id: 'list-1', name: 'Musées', icon: 'star', colour: '#E0862F', places: [LOUVRE, LOUVRE] };

describe('the order of an opened list', () => {
  it('says its places are nearest to the visitor first', () => {
    expect(orderText({ list: MUSEUMS, places: MUSEUMS.places, nearest: 'visitor' })).toBe('2 places, nearest to you first');
  });

  it('says its places are by distance from the centre of the map', () => {
    expect(orderText({ list: MUSEUMS, places: MUSEUMS.places, nearest: 'centre' })).toBe('2 places, by distance');
  });

  it('only counts an empty list', () => {
    expect(orderText({ list: FAVOURITES, places: [], nearest: 'visitor' })).toBe('0 places');
  });
});
