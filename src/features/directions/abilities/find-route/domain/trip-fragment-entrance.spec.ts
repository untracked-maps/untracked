import { describe, expect, it } from 'vitest';
import type { Trip } from './trip';
import { fragmentOfTrip, tripOfFragment } from './trip-fragment';

const SOUTH = { longitude: 2.36, latitude: 48.8592 };

const SQUARE = '48.8592,2.36,Square';

const ENTERED: Trip = {
  from: { kind: 'position' },
  to: { kind: 'point', name: 'Square', at: { longitude: 2.36, latitude: 48.86 }, entrance: { side: 'south', at: SOUTH } }
};

describe('the entrance of a trip in a fragment', () => {
  it('writes the entrance chosen in place of the point of the place', () => {
    expect(decodeURIComponent(fragmentOfTrip(ENTERED))).toBe(`from=position&to=${SQUARE}&toEntrance=south`);
  });

  it('writes the side of the entrance of a stop', () => {
    expect(fragmentOfTrip({ ...ENTERED, via: ENTERED.to })).toContain('viaEntrance=south');
  });

  it('writes the side of the entrance of a start', () => {
    expect(fragmentOfTrip({ ...ENTERED, from: ENTERED.to })).toContain('fromEntrance=south');
  });

  it('reads the entrance at the point written', () => {
    expect(tripOfFragment(`from=position&to=${SQUARE}&toEntrance=south`)?.to).toEqual({
      kind: 'point',
      name: 'Square',
      at: SOUTH,
      entrance: { side: 'south', at: SOUTH }
    });
  });

  it('reads every side', () => {
    expect(
      ['north', 'east', 'west'].map((side) => tripOfFragment(`from=${SQUARE}&fromEntrance=${side}&to=position`)?.from)
    ).toMatchObject([{ entrance: { side: 'north' } }, { entrance: { side: 'east' } }, { entrance: { side: 'west' } }]);
  });

  it('reads no entrance of an unknown side', () => {
    expect(tripOfFragment(`from=position&to=${SQUARE}&toEntrance=up`)?.to).not.toHaveProperty('entrance');
  });

  it('reads no entrance for the position of the visitor', () => {
    expect(tripOfFragment(`from=position&fromEntrance=south&to=${SQUARE}`)?.from).toEqual({ kind: 'position' });
  });

  it('reads no entrance of a point that does not open', () => {
    expect(tripOfFragment(`from=position&via=nowhere&viaEntrance=south&to=${SQUARE}`)).not.toHaveProperty('via');
  });
});
