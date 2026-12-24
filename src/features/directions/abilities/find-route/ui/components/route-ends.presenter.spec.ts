import { describe, expect, it } from 'vitest';
import type { Mode } from '../../../../domain/mode';
import type { Directions } from '../../domain/find-route';
import type { Endpoint, Trip } from '../../domain/trip';
import { endMarksOf } from './route-ends.presenter';

const HOME = { longitude: 2.35, latitude: 48.85 };
const HALFWAY = { longitude: 2.355, latitude: 48.855 };
const LUNE = { longitude: 2.36, latitude: 48.86 };
const DOOR = { longitude: 2.361, latitude: 48.861 };
const NOW = new Date('2026-12-07T14:00:00Z');

const POSITION: Endpoint = { kind: 'position' };
const BAKERY: Endpoint = { kind: 'point', name: 'Lune', at: LUNE };
const HOUSE: Endpoint = { kind: 'point', name: 'Maison', at: HOME };

const locating = (trip: Trip): Directions => ({ kind: 'locating', mode: 'walk', trip });

const routed = (trip: Trip, mode: Mode = 'walk'): Directions => ({
  kind: 'routed',
  mode,
  bike: 'regular',
  lineKinds: [],
  trip,
  routes: {
    walk: {
      departure: NOW,
      arrival: NOW,
      distance: 1000,
      legs: [
        { mode: 'walk', path: [HOME, HALFWAY] },
        { mode: 'walk', path: [HALFWAY, HALFWAY] },
        { mode: 'walk', path: [HALFWAY, DOOR, LUNE] }
      ]
    }
  },
  fastest: false,
  others: []
});

describe('the ends of the trip marked on the map', () => {
  it('are none while the directions are closed', () => {
    expect(endMarksOf({ kind: 'closed' })).toEqual([]);
  });

  it('are the position of the visitor and the destination', () => {
    expect(endMarksOf(routed({ from: POSITION, to: BAKERY }))).toEqual([
      { kind: 'position', at: HOME },
      { kind: 'arrival', at: LUNE }
    ]);
  });

  it('are the start chosen and the position of the visitor', () => {
    expect(endMarksOf(routed({ from: HOUSE, to: POSITION }))).toEqual([
      { kind: 'start', at: HOME },
      { kind: 'position', at: LUNE }
    ]);
  });

  it('are still the position of the visitor when only another mode has a route', () => {
    expect(endMarksOf(routed({ from: POSITION, to: BAKERY }, 'transit'))).toEqual([
      { kind: 'position', at: HOME },
      { kind: 'arrival', at: LUNE }
    ]);
  });

  it('are the points chosen while the route is computed', () => {
    expect(endMarksOf(locating({ from: HOUSE, to: BAKERY }))).toEqual([
      { kind: 'start', at: HOME },
      { kind: 'arrival', at: LUNE }
    ]);
  });

  it('leave out the position of the visitor until the route is known', () => {
    expect(endMarksOf(locating({ from: POSITION, to: BAKERY }))).toEqual([{ kind: 'arrival', at: LUNE }]);
  });

  it('mark the entrance where the route arrives', () => {
    const to: Endpoint = { ...BAKERY, entrance: { side: 'north', at: DOOR } };
    expect(endMarksOf(locating({ from: POSITION, to }))).toEqual([{ kind: 'arrival', at: DOOR }]);
  });
});
