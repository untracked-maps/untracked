import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Itinerary, Leg, PlanQuery } from '../../domain/itinerary';
import type { Coordinates } from '../../domain/trip';
import { lengthAlong } from './fake-geometry';
import { rentalLegs } from './fake-rental';
import type { FakeStation } from './fake-stations';
import { staircaseEngine } from './staircase-engine';

const found = ([first]: readonly Itinerary[]): Itinerary => first ?? expect.unreachable('no route');

const START = { longitude: 2.35, latitude: 48.85 };
const END = { longitude: 2.38, latitude: 48.88 };
const STOP = { longitude: 2.37, latitude: 48.86 };
const DEPARTURE = new Date('2026-12-09T14:00:00Z');
const MINUTE = 60_000;
const SHARED: PlanQuery = { at: DEPARTURE, arriveBy: false, rental: true };

const rented = async (query: PlanQuery = SHARED): Promise<Itinerary> =>
  found(await firstValueFrom(staircaseEngine(START, END, 'bike', query)));

const legsOf = async (): Promise<readonly Leg[]> => (await rented()).legs;

const emptyAround = (at: Coordinates): readonly FakeStation[] => [
  { name: 'Quai', at, renting: true, vehicles: 0, electric: 0, docks: 5 }
];

const fullAround = (at: Coordinates): readonly FakeStation[] => [
  { name: 'Quai', at, renting: true, vehicles: 3, electric: 0, docks: 0 }
];

describe('a fake route on a Vélib’', () => {
  it('walks to a station, rides to another, then walks', async () => {
    expect((await legsOf()).map(({ mode }) => mode)).toEqual(['walk', 'bike', 'walk']);
  });

  it('gives a single route', async () => {
    expect(await firstValueFrom(staircaseEngine(START, END, 'bike', SHARED))).toHaveLength(1);
  });

  it('starts its ride where the first walk ends', async () => {
    const [walk, ride] = await legsOf();
    expect(ride?.path[0]).toBe(walk?.path.at(-1));
  });

  it('ends its ride where the last walk starts', async () => {
    const [, ride, walk] = await legsOf();
    expect(walk?.path[0]).toBe(ride?.path.at(-1));
  });

  it('walks from the start and to the destination', async () => {
    const legs = await legsOf();
    expect([legs[0]?.path[0], legs.at(-1)?.path.at(-1)]).toEqual([START, END]);
  });

  it('takes the bike at the nearest station with a bike, left at the nearest one with a free dock', async () => {
    expect((await legsOf())[1]?.rental).toEqual({
      systemName: 'Vélib’',
      url: 'https://www.velib-metropole.fr/',
      from: { name: 'Quai Bernard', vehiclesAvailable: 3, electricAvailable: 0, docksAvailable: 12 },
      to: { name: 'Place Carnot', vehiclesAvailable: 4, electricAvailable: 2, docksAvailable: 2 }
    });
  });

  it('walks at 80 metres a minute and rides at 250', async () => {
    const { departure, arrival, legs } = await rented();
    const minutes = legs.reduce((sum, { mode, path }) => sum + lengthAlong(path) / (mode === 'walk' ? 80 : 250), 0);
    expect((arrival.getTime() - departure.getTime()) / MINUTE).toBeCloseTo(minutes, 3);
  });

  it('times each part at its own speed', async () => {
    expect((await legsOf()).map(({ duration }) => duration)).toEqual([117, 1327, 117]);
  });

  it('measures each walk', async () => {
    expect((await legsOf()).map(({ distance }) => distance)).toEqual([156, undefined, 156]);
  });

  it('gives the turns of the ride', async () => {
    expect((await legsOf())[1]?.steps?.map(({ turn }) => turn)).toEqual(['depart', 'left']);
  });
});

describe('a fake route without a Vélib’', () => {
  it('walks without a Vélib’ on foot', async () => {
    expect(found(await firstValueFrom(staircaseEngine(START, END, 'walk', SHARED))).legs.map(({ mode }) => mode)).toEqual([
      'walk'
    ]);
  });

  it('rides the visitor’s own bike through a stop', async () => {
    const { legs } = await rented({ ...SHARED, via: STOP });
    expect(legs.map(({ mode }) => mode)).toEqual(['bike', 'bike']);
  });

  it('rides the visitor’s own bike when not asked for a Vélib’', async () => {
    expect((await rented({ at: DEPARTURE, arriveBy: false })).legs).toHaveLength(1);
  });
});

describe('a fake Vélib’ of use', () => {
  it('is taken when it takes as many minutes as walking', async () => {
    const asLong = { longitude: 2.3525, latitude: 48.851_75 };
    expect(found(await firstValueFrom(staircaseEngine(START, asLong, 'bike', SHARED))).legs).toHaveLength(3);
  });
});

describe('a fake Vélib’ of no use', () => {
  it('gives way to the visitor’s own bike when walking is quicker', async () => {
    const near = { longitude: 2.352, latitude: 48.85 };
    expect(found(await firstValueFrom(staircaseEngine(START, near, 'bike', SHARED))).legs.map(({ mode }) => mode)).toEqual([
      'bike'
    ]);
  });

  it('gives way to the visitor’s own bike beyond the network', async () => {
    const versailles = { longitude: 2.13, latitude: 48.8 };
    expect(found(await firstValueFrom(staircaseEngine(versailles, END, 'bike', SHARED))).legs.map(({ mode }) => mode)).toEqual([
      'bike'
    ]);
  });
});

describe('the legs of a fake Vélib’', () => {
  it('are none without a station to take a bike', () => {
    expect(rentalLegs(START, END, emptyAround)).toBeUndefined();
  });

  it('are none without a station to leave the bike', () => {
    expect(rentalLegs(START, END, fullAround)).toBeUndefined();
  });
});
