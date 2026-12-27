import { describe, expect, it } from 'vitest';
import type { PlaceList, SavedPlace } from '../../../../domain/place-lists';
import { listShared, orderText, placeDetails, receivedText } from './opened-list.presenter';

const LOUVRE: SavedPlace = { id: 'louvre', name: 'Louvre', coordinates: { longitude: 2.3376, latitude: 48.8606 } };
const FAVOURITES: PlaceList = { id: 'favourites', icon: 'heart', colour: '#D63A7A', places: [] };
const MUSEUMS: PlaceList = { id: 'list-1', name: 'Musées', icon: 'star', colour: '#E0862F', places: [LOUVRE, LOUVRE] };

describe('the order of an opened list', () => {
  it('says its places are nearest to the visitor first', () => {
    expect(orderText({ list: MUSEUMS, places: [], nearest: 'visitor' })).toBe('2 places, nearest to you first');
  });

  it('says its places are by distance from the centre of the map', () => {
    expect(orderText({ list: MUSEUMS, places: [], nearest: 'centre' })).toBe('2 places, by distance');
  });

  it('only counts an empty list', () => {
    expect(orderText({ list: FAVOURITES, places: [], nearest: 'visitor' })).toBe('0 places');
  });
});

const AT_HOME: SavedPlace = {
  ...LOUVRE,
  address: { street: 'Rue de Rivoli', postalCode: '75001', addressLocality: 'Paris', addressCountry: 'FR' }
};

const cityOf = ({ addressLocality }: { readonly addressLocality: string }): string => addressLocality;

describe('the details of a place of the list', () => {
  it('are its type then its address', () => {
    expect(placeDetails(AT_HOME, 'Museum', cityOf)).toBe('Museum · Paris');
  });

  it('are its address alone when its type is unknown', () => {
    expect(placeDetails(AT_HOME, undefined, cityOf)).toBe('Paris');
  });

  it('are its type alone while its address cannot be written yet', () => {
    expect(placeDetails(AT_HOME, 'Museum', undefined)).toBe('Museum');
  });

  it('are its type alone without address', () => {
    expect(placeDetails(LOUVRE, 'Museum', cityOf)).toBe('Museum');
  });

  it.each(['address', 'street'])('leave the street out of a saved %s, whose name says it', (kind) => {
    const address = {
      houseNumber: '12',
      street: 'Rue de Tolbiac',
      postalCode: '75013',
      addressLocality: 'Paris',
      addressCountry: 'FR'
    };
    const written = ({ houseNumber = '', street = '', postalCode, addressLocality, addressCountry }: typeof address): string =>
      `${houseNumber}${street}${postalCode} ${addressLocality} ${addressCountry}`;
    expect(
      placeDetails({ ...LOUVRE, kind, address }, undefined, (shown) => written({ houseNumber: '', street: '', ...shown }))
    ).toBe('75013 Paris FR');
  });

  it('leave out an empty address', () => {
    expect(placeDetails(AT_HOME, 'Museum', () => '')).toBe('Museum');
  });
});

describe('the count of a list received', () => {
  it('says the list was shared and counts its places', () => {
    expect(receivedText(MUSEUMS)).toBe('Shared list · 2 places');
  });
});

describe('a list shared', () => {
  it('sends its name, its look and its places, under a title that counts them', () => {
    expect(listShared(MUSEUMS)).toStrictEqual({
      list: { name: 'Musées', icon: 'star', colour: '#E0862F', places: [LOUVRE, LOUVRE] },
      title: 'Musées · 2 places',
      copied: 'List link copied'
    });
  });

  it('sends Favoris under its name', () => {
    expect(listShared(FAVOURITES).list.name).toBe('Favourites');
  });
});
