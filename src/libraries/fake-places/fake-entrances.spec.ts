import { describe, expect, it } from 'vitest';
import { fakeEntrances } from './fake-entrances';

const CENTRE = { longitude: 2.36, latitude: 48.86 };

describe('the fake entrances of a place', () => {
  it('open a park on its four sides', () => {
    expect(fakeEntrances('park', CENTRE)).toEqual({
      entrances: [
        { longitude: 2.36, latitude: 48.8607 },
        { longitude: 2.36, latitude: 48.8593 },
        { longitude: 2.361, latitude: 48.86 },
        { longitude: 2.359, latitude: 48.86 }
      ]
    });
  });

  it('round the entrances to the precision of the places', () => {
    expect(fakeEntrances('park', { longitude: 2.123_456, latitude: 48.123_456 }).entrances?.[0]).toEqual({
      longitude: 2.123_46,
      latitude: 48.124_16
    });
  });

  it('give no entrance to a place that is not a park', () => {
    expect(fakeEntrances('garden', CENTRE)).toEqual({});
  });
});
