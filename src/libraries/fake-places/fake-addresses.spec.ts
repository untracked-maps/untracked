import { base, fr } from '@faker-js/faker';
import { describe, expect, it } from 'vitest';
import { fakeAddresses } from './fake-addresses';
import { fakePlaces } from './fake-places';
import type { FakeZone } from './fake-zone';

const DINARD: FakeZone = {
  id: 'fake-dinard',
  city: 'Dinard',
  country: 'FR',
  region: 'Bretagne',
  timeZone: 'Europe/Paris',
  locale: [fr, base],
  bounds: { west: -2.09, south: 48.61, east: -2.03, north: 48.64 },
  streetViewBox: { west: -2.09, south: 48.61, east: -2.03, north: 48.64 },
  postcodes: ['35800'],
  landmarks: [
    {
      id: 'villa-les-roches-brunes',
      name: 'Villa Les Roches Brunes',
      kind: 'monument',
      address: {
        houseNumber: '1',
        street: 'Allée des Douaniers',
        postalCode: '35800',
        addressLocality: 'Dinard',
        addressCountry: 'FR'
      },
      coordinates: { longitude: -2.051_47, latitude: 48.633_51 },
      fame: 60
    },
    {
      id: 'promenade-du-clair-de-lune',
      name: 'Promenade du Clair de Lune',
      kind: 'garden',
      address: {
        street: 'Promenade du Clair de Lune',
        postalCode: '35800',
        addressLocality: 'Dinard',
        addressCountry: 'FR'
      },
      coordinates: { longitude: -2.0539, latitude: 48.6312 },
      fame: 50
    }
  ],
  transitStations: [],
  beyond: [],
  districts: [
    { name: 'Saint-Énogat', postcode: '35800', coordinates: { longitude: -2.067, latitude: 48.638 } },
    { name: 'La Vicomté', postcode: '35800', coordinates: { longitude: -2.034, latitude: 48.621 } }
  ]
};

const ADDRESSES = fakeAddresses(DINARD);

const WITH_A_TRANSIT_STATION: FakeZone = {
  ...DINARD,
  transitStations: [
    {
      id: 'station-dinard',
      name: 'Dinard',
      kind: 'station',
      address: { postalCode: '35800', addressLocality: 'Dinard', addressCountry: 'FR' },
      coordinates: { longitude: -2.06, latitude: 48.63 },
      fame: 0
    }
  ]
};

describe('fake addresses', () => {
  it('leave out a place whose address has no street', () => {
    expect(fakeAddresses(WITH_A_TRANSIT_STATION)).toEqual(ADDRESSES);
  });

  it('start with the address of the first place, in components', () => {
    expect(ADDRESSES[0]).toEqual({
      kind: 'address',
      houseNumber: '1',
      street: 'Allée des Douaniers',
      postalCode: '35800',
      addressLocality: 'Dinard',
      addressCountry: 'FR',
      coordinates: { longitude: -2.051_47, latitude: 48.633_51 }
    });
  });

  it('name a street when the address of a place has no number', () => {
    expect(ADDRESSES[1]).toEqual({
      kind: 'street',
      street: 'Promenade du Clair de Lune',
      postalCode: '35800',
      addressLocality: 'Dinard',
      addressCountry: 'FR',
      coordinates: { longitude: -2.0539, latitude: 48.6312 }
    });
  });

  it('hold the address of every place', () => {
    expect(ADDRESSES.filter(({ kind }) => kind !== 'district')).toHaveLength(fakePlaces(DINARD).length);
  });

  it('end with the districts of their zone', () => {
    expect(ADDRESSES.filter(({ kind }) => kind === 'district')).toHaveLength(2);
  });

  it('place a district in the city of its zone', () => {
    expect(ADDRESSES.at(-1)).toEqual({
      kind: 'district',
      name: 'La Vicomté',
      postalCode: '35800',
      addressLocality: 'Dinard',
      addressCountry: 'FR',
      coordinates: { longitude: -2.034, latitude: 48.621 }
    });
  });
});
