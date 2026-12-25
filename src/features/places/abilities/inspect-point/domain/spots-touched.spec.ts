import { firstValueFrom, of, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Coordinates, InspectedSpot } from './inspect-point';
import { spotsTouched } from './spots-touched';

const LOUVRE: Coordinates = { longitude: 2.337_64, latitude: 48.860_61 };

const touchedAmong = (...states: readonly InspectedSpot[]): Promise<readonly Coordinates[]> =>
  firstValueFrom(spotsTouched(of(...states)).pipe(toArray()));

describe('the spots touched on the map', () => {
  it('tells a spot once, as soon as its address is looked for', async () => {
    expect(
      await touchedAmong({ kind: 'none' }, { kind: 'looking', spot: LOUVRE }, { kind: 'no-address', spot: LOUVRE })
    ).toEqual([LOUVRE]);
  });

  it('leaves out a spot that comes from a link', async () => {
    expect(await touchedAmong({ kind: 'looking', spot: LOUVRE, shared: { outside: false } })).toEqual([]);
  });
});
