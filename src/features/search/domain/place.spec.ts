import { describe, expect, it } from 'vitest';
import { namesOf, type Place } from './place';

const POMPIDOU: Place = {
  id: 'centre-pompidou',
  name: 'Centre Pompidou',
  kind: 'museum',
  address: { postalCode: '75004', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.352_22, latitude: 48.860_64 },
  fame: 88
};

describe('names of a place', () => {
  it('are its name alone when it has no other name', () => {
    expect(namesOf(POMPIDOU)).toEqual(['Centre Pompidou']);
  });

  it('are its name, then its other names', () => {
    expect(namesOf({ ...POMPIDOU, alternateName: ['Beaubourg'] })).toEqual(['Centre Pompidou', 'Beaubourg']);
  });
});
