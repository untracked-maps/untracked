import { describe, expect, it } from 'vitest';
import { fragmentOfTrip, tripOfFragment } from './trip-fragment';

const BAKERY = { kind: 'point', name: 'Boulangerie Lune', at: { longitude: 2.36, latitude: 48.86 } } as const;

describe('trip of a fragment', () => {
  it('reads the position of the visitor as a word', () => {
    expect(tripOfFragment('map=15/48/2&from=position&to=48.86,2.36,Boulangerie+Lune')).toEqual({
      from: { kind: 'position' },
      to: BAKERY
    });
  });

  it('keeps the commas of a name', () => {
    expect(tripOfFragment('from=48.86,2.36,Lune, Paris&to=position')?.from).toEqual({
      kind: 'point',
      name: 'Lune, Paris',
      at: { longitude: 2.36, latitude: 48.86 }
    });
  });

  it('reads negative coordinates', () => {
    expect(tripOfFragment('from=-33.9,-70.6,Santiago&to=position')?.from).toEqual({
      kind: 'point',
      name: 'Santiago',
      at: { longitude: -70.6, latitude: -33.9 }
    });
  });

  it('reads the edges of the world', () => {
    expect(tripOfFragment('from=-90,-180,South&to=90,180,North')).toEqual({
      from: { kind: 'point', name: 'South', at: { longitude: -180, latitude: -90 } },
      to: { kind: 'point', name: 'North', at: { longitude: 180, latitude: 90 } }
    });
  });

  it('opens no trip without a start', () => {
    expect(tripOfFragment('to=position')).toBeUndefined();
  });

  it('opens no trip without a destination', () => {
    expect(tripOfFragment('from=position')).toBeUndefined();
  });

  it('opens no trip for a point without a name', () => {
    expect(tripOfFragment('from=position&to=48.86,2.36')).toBeUndefined();
  });

  it('opens no trip for an empty name', () => {
    expect(tripOfFragment('from=position&to=48.86,2.36,')).toBeUndefined();
  });
});

describe('trip of a fragment with a wrong name', () => {
  it('opens no trip for a name of more than 300 characters', () => {
    expect(tripOfFragment(`from=position&to=48.86,2.36,${'a'.repeat(301)}`)).toBeUndefined();
  });

  it('opens a trip for a name of 300 characters', () => {
    expect(tripOfFragment(`from=position&to=48.86,2.36,${'a'.repeat(300)}`)).toBeDefined();
  });
});

describe('trip of a fragment that is not one', () => {
  it('opens no trip for a latitude that is not a number', () => {
    expect(tripOfFragment('from=position&to=north,2.36,Lune')).toBeUndefined();
  });

  it('opens no trip for a longitude written with an exponent', () => {
    expect(tripOfFragment('from=position&to=48.86,2e1,Lune')).toBeUndefined();
  });

  it('opens no trip for a latitude with something before its number', () => {
    expect(tripOfFragment(['from=position', 'to=x48.86,2.36,Lune'].join('&'))).toBeUndefined();
  });

  it('opens no trip for a longitude with something after its number', () => {
    expect(tripOfFragment('from=position&to=48.86,2.36x,Lune')).toBeUndefined();
  });

  it('opens no trip beyond the poles', () => {
    expect(tripOfFragment('from=position&to=90.1,2.36,Lune')).toBeUndefined();
  });

  it('opens no trip below the south pole', () => {
    expect(tripOfFragment('from=position&to=-90.1,2.36,Lune')).toBeUndefined();
  });

  it('opens no trip beyond the date line', () => {
    expect(tripOfFragment('from=position&to=48.86,180.1,Lune')).toBeUndefined();
  });

  it('opens no trip before the date line', () => {
    expect(tripOfFragment('from=position&to=48.86,-180.1,Lune')).toBeUndefined();
  });
});

describe('fragment of a trip', () => {
  it('writes the position of the visitor as a word, never as coordinates', () => {
    expect(fragmentOfTrip({ from: { kind: 'position' }, to: BAKERY })).toBe(
      ['from=position', ['to=48.86', '2.36', 'Boulangerie+Lune'].join('%2C')].join('&')
    );
  });

  it('rounds coordinates to five decimals', () => {
    expect(
      fragmentOfTrip({
        from: { kind: 'point', name: 'A', at: { longitude: 2.123_456_7, latitude: 48.987_654_3 } },
        to: { kind: 'position' }
      })
    ).toBe([['from=48.98765', '2.12346', 'A'].join('%2C'), 'to=position'].join('&'));
  });

  it('writes nothing when no trip is open', () => {
    expect(fragmentOfTrip(undefined)).toBe('');
  });

  it('reads back what it writes', () => {
    const trip = { from: { kind: 'position' }, to: BAKERY } as const;
    expect(tripOfFragment(fragmentOfTrip(trip))).toEqual(trip);
  });
});
