import { describe, expect, it } from 'vitest';
import { accessesOf } from './fake-accesses';

describe('the fictitious accesses of the fake service', () => {
  it('give a subway an entrance, an exit on a street and a car of five', () => {
    expect(accessesOf('subway', 9)).toEqual({
      entrance: { code: '2' },
      exit: { code: '4', name: 'Rond-Point des Hêtres' },
      board: { car: 5, cars: 5 }
    });
  });

  it('give a train a car of eight', () => {
    expect(accessesOf('rail', 9).board).toEqual({ car: 2, cars: 8 });
  });

  it('give a bus no advice', () => {
    expect(accessesOf('bus', 9)).toEqual({});
  });

  it('give a tram no advice', () => {
    expect(accessesOf('tram', 9)).toEqual({});
  });
});
