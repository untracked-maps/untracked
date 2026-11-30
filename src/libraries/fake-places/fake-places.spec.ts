import { base, fr } from '@faker-js/faker';
import { describe, expect, it } from 'vitest';
import type { FakePlace } from './fake-place';
import { fakePictures, fakePlaces, fakePlacesBeyond } from './fake-places';
import { streetViewByHand } from './fake-street-views';
import type { FakeZone } from './fake-zone';

const landmarkOf = (id: string, tags?: Record<string, string>): FakePlace => ({
  id,
  name: id,
  kind: 'attraction',
  address: { street: 'Rue Rambuteau', postalCode: '75004', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.352_22, latitude: 48.860_64 },
  fame: 90,
  ...(tags === undefined ? {} : { tags })
});

const ZONE: FakeZone = {
  id: 'fake-zone',
  city: 'Paris',
  country: 'FR',
  region: 'Île-de-France',
  timeZone: 'Europe/Paris',
  locale: [fr, base],
  bounds: { west: 2.35, south: 48.855, east: 2.37, north: 48.865 },
  streetViewBox: { west: 2.35, south: 48.855, east: 2.37, north: 48.865 },
  postcodes: ['75004'],
  landmarks: [landmarkOf('tour-saint-jacques'), landmarkOf('centre-pompidou', streetViewByHand('centre-pompidou'))],
  transitStations: [],
  beyond: [
    {
      id: 'chateau-de-versailles',
      name: 'Château de Versailles',
      kind: 'attraction',
      coordinates: { longitude: 2.120_36, latitude: 48.804_85 },
      fame: 95
    },
    {
      id: 'basilique-de-saint-denis',
      name: 'Basilique de Saint-Denis',
      kind: 'place-of-worship',
      coordinates: { longitude: 2.359_72, latitude: 48.935_56 },
      fame: 80
    }
  ],
  districts: []
};

const IN_LYON: FakeZone = {
  ...ZONE,
  bounds: { west: 4.82, south: 45.75, east: 4.84, north: 45.77 },
  streetViewBox: { west: 4.82, south: 45.75, east: 4.84, north: 45.77 }
};

const WITH_STREET_VIEWS_ELSEWHERE: FakeZone = {
  ...ZONE,
  streetViewBox: { west: 4.82, south: 45.75, east: 4.84, north: 45.77 }
};

const WITH_A_TRANSIT_STATION: FakeZone = {
  ...ZONE,
  transitStations: [
    {
      id: 'station-rambuteau',
      name: 'Rambuteau',
      kind: 'station',
      address: { postalCode: '75003', addressLocality: 'Paris', addressCountry: 'FR' },
      coordinates: { longitude: 2.353_06, latitude: 48.861_46 },
      fame: 0
    }
  ]
};

describe('fake places', () => {
  it('end with the transit stations of their zone', () => {
    expect(fakePlaces(WITH_A_TRANSIT_STATION).at(-1)?.id).toBe('station-rambuteau');
  });

  it('give no family to a transit station, so that it shows no dot', () => {
    expect(fakePlaces(WITH_A_TRANSIT_STATION).at(-1)).not.toHaveProperty('family');
  });

  it('keep the other places when a zone has transit stations', () => {
    expect(fakePlaces(WITH_A_TRANSIT_STATION).slice(0, -1)).toEqual(fakePlaces(ZONE));
  });

  it('start with the landmarks of their zone', () => {
    expect(fakePlaces(ZONE)[0]?.id).toBe('tour-saint-jacques');
  });

  it('hold two thousand drawn places and six of each added kind after the landmarks', () => {
    expect(fakePlaces(ZONE).filter(({ id }) => id.startsWith('fake-zone-'))).toHaveLength(2222);
  });

  it('number the added places after the drawn ones', () => {
    expect(fakePlaces(ZONE).find(({ kind }) => kind === 'fast-food')?.id).toBe('fake-zone-2001');
  });

  it('give each landmark its family', () => {
    expect(fakePlaces(ZONE)[0]?.family).toBe('sight');
  });

  it('give each generated place its rank', () => {
    expect(fakePlaces(ZONE).filter(({ rank }) => rank >= 0 && rank < 200)).toHaveLength(fakePlaces(ZONE).length);
  });

  it('show each place from a zoom between 11.5 and 16.5, by steps of 0.25', () => {
    expect(
      fakePlaces(ZONE).filter(({ minzoom }) => minzoom < 11.5 || minzoom > 16.5 || !Number.isInteger(minzoom * 4))
    ).toEqual([]);
  });

  it('give each place its own id', () => {
    expect(new Set(fakePlaces(ZONE).map(({ id }) => id)).size).toBe(fakePlaces(ZONE).length);
  });
});

describe('fake places beyond the zone', () => {
  it('are the places beyond the zone, in their order', () => {
    expect(fakePlacesBeyond(ZONE).map(({ id }) => id)).toEqual(['chateau-de-versailles', 'basilique-de-saint-denis']);
  });

  it('get their family', () => {
    expect(fakePlacesBeyond(ZONE)[0]?.family).toBe('sight');
  });

  it('get the zoom they show from', () => {
    expect(fakePlacesBeyond(ZONE)[0]?.minzoom).toBe(11.75);
  });

  it('share no id with the places of the zone', () => {
    expect(fakePlacesBeyond(ZONE).filter(({ id }) => fakePlaces(ZONE).some((place) => place.id === id))).toEqual([]);
  });
});

describe('fake pictures', () => {
  it('are those the places name in their key panoramax', () => {
    expect(fakePictures(ZONE).map(({ id }) => id)).toEqual(
      fakePlaces(ZONE).flatMap(({ tags }) => (tags?.['panoramax'] === undefined ? [] : [tags['panoramax']]))
    );
  });

  it('start with the landmarks chosen by hand', () => {
    expect(fakePictures(ZONE)[0]?.id).toBe('centre-pompidou');
  });

  it('are drawn for generated places of the zone too', () => {
    expect(fakePictures(ZONE).length).toBeGreaterThan(1);
  });

  it('are drawn inside the street-view box of a zone elsewhere than Paris', () => {
    expect(fakePictures(IN_LYON).length).toBeGreaterThan(1);
  });

  it('are drawn only inside the street-view box of the zone', () => {
    expect(fakePictures(WITH_STREET_VIEWS_ELSEWHERE).map(({ id }) => id)).toEqual(['centre-pompidou']);
  });
});
