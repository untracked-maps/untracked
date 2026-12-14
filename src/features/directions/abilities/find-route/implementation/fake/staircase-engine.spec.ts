import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Mode } from '../../../../domain/mode';
import type { Itinerary, Step } from '../../domain/itinerary';
import type { Coordinates } from '../../domain/trip';
import { staircaseEngine } from './staircase-engine';

const START = { longitude: 2.35, latitude: 48.85 };
const END = { longitude: 2.38, latitude: 48.88 };
const found = ([first]: readonly Itinerary[]): Itinerary => first ?? expect.unreachable('no route');

const DEPARTURE = new Date('2026-12-07T14:00:00Z');
const MINUTE = 60_000;
const NIGHT = new Date('2026-12-13T02:00:00Z');

const rounded = ({ longitude, latitude }: Coordinates): Coordinates => ({
  longitude: Number(longitude.toFixed(9)),
  latitude: Number(latitude.toFixed(9))
});

const routesBy = (mode: Mode, end: Coordinates = END): Promise<readonly Itinerary[]> =>
  firstValueFrom(staircaseEngine(START, end, mode, { at: DEPARTURE, arriveBy: false }));

const routeBy = async (mode: Mode): Promise<Itinerary> => found(await routesBy(mode));

const stepsAt = async (rank: number, end: Coordinates = END): Promise<readonly Step[] | undefined> =>
  (await routesBy('walk', end))[rank]?.legs[0].steps;

const stepsOf = async (rank: number, end: Coordinates = END): Promise<readonly Omit<Step, 'at'>[] | undefined> =>
  (await stepsAt(rank, end))?.map(({ turn, distance }) => ({ turn, distance }));

const minutesBy = async (mode: Mode): Promise<number> => {
  const { departure, arrival } = await routeBy(mode);
  return (arrival.getTime() - departure.getTime()) / MINUTE;
};

describe('a fake route in three stairs', () => {
  it('goes east, then north, three times', async () => {
    const [{ mode, path }] = (await routeBy('walk')).legs;
    expect({ mode, path: path.map(rounded) }).toEqual({
      mode: 'walk',
      path: [
        START,
        { longitude: 2.36, latitude: 48.85 },
        { longitude: 2.36, latitude: 48.86 },
        { longitude: 2.37, latitude: 48.86 },
        { longitude: 2.37, latitude: 48.87 },
        { longitude: 2.38, latitude: 48.87 },
        END
      ]
    });
  });

  it('measures the length of its stairs, in metres', async () => {
    expect((await routeBy('car')).distance).toBe(5531);
  });

  it('leaves at the time asked', async () => {
    expect((await routeBy('bike')).departure).toEqual(DEPARTURE);
  });

  it('arrives at the time asked', async () => {
    const route = found(await firstValueFrom(staircaseEngine(START, END, 'bike', { at: DEPARTURE, arriveBy: true })));
    expect(route.arrival).toEqual(DEPARTURE);
  });

  it('leaves early enough to arrive at the time asked', async () => {
    const route = found(await firstValueFrom(staircaseEngine(START, END, 'walk', { at: DEPARTURE, arriveBy: true })));
    expect((DEPARTURE.getTime() - route.departure.getTime()) / MINUTE).toBeCloseTo(69.131, 3);
  });

  it('walks at 80 metres a minute', async () => {
    expect(await minutesBy('walk')).toBeCloseTo(69.131, 3);
  });

  it('rides at 250 metres a minute', async () => {
    expect(await minutesBy('bike')).toBeCloseTo(22.122, 3);
  });

  it('drives at 300 metres a minute on free-flowing roads', async () => {
    const route = found(await firstValueFrom(staircaseEngine(START, END, 'car', { at: NIGHT, arriveBy: false })));
    expect((route.arrival.getTime() - route.departure.getTime()) / MINUTE).toBeCloseTo(18.435, 3);
  });
});

describe('other fake routes', () => {
  it('gives two other routes on foot, by bike and by car', async () => {
    expect((await routesBy('bike')).map(({ distance }) => distance)).toEqual([5531, 5530, 6858]);
  });

  it('gives three departures on each of five combinations of lines by transit', async () => {
    expect(await routesBy('transit')).toHaveLength(15);
  });

  it('gives a single route under 300 metres as the crow flies', async () => {
    expect(await routesBy('walk', { longitude: 2.354_091_8, latitude: 48.85 })).toHaveLength(1);
  });

  it('gives other routes from 300 metres as the crow flies', async () => {
    expect(await routesBy('walk', { longitude: 2.354_104_1, latitude: 48.85 })).toHaveLength(3);
  });

  it('goes north first, then east, three times', async () => {
    expect((await routesBy('walk'))[1]?.legs[0].path.map(rounded)).toEqual([
      START,
      { longitude: 2.35, latitude: 48.86 },
      { longitude: 2.36, latitude: 48.86 },
      { longitude: 2.36, latitude: 48.87 },
      { longitude: 2.37, latitude: 48.87 },
      { longitude: 2.37, latitude: 48.88 },
      END
    ]);
  });

  it('goes around the block, away from the destination first', async () => {
    expect((await routesBy('walk'))[2]?.legs[0].path.map(rounded)).toEqual([
      START,
      { longitude: 2.35, latitude: 48.844_031_792 },
      { longitude: 2.38, latitude: 48.844_031_792 },
      END
    ]);
  });

  it('goes around the block southwards to a destination due east', async () => {
    const [, away] = (await routesBy('walk', { longitude: 2.38, latitude: 48.85 }))[2]?.legs[0].path ?? [];
    expect(away?.latitude).toBeLessThan(48.85);
  });

  it('goes around the block northwards to a destination in the south', async () => {
    const [, away] =
      (await firstValueFrom(staircaseEngine(END, START, 'walk', { at: DEPARTURE, arriveBy: false })))[2]?.legs[0].path ?? [];
    expect(away?.latitude).toBeCloseTo(48.885_968, 6);
  });
});

describe('the steps of a fake route', () => {
  it('departs, then turns left and right at each corner', async () => {
    expect(await stepsOf(0)).toEqual([
      { turn: 'depart', distance: 732 },
      { turn: 'left', distance: 1112 },
      { turn: 'right', distance: 732 },
      { turn: 'left', distance: 1112 },
      { turn: 'right', distance: 731 },
      { turn: 'left', distance: 1112 }
    ]);
  });

  it('turns right first when it goes north first', async () => {
    expect((await stepsOf(1))?.[1]).toEqual({ turn: 'right', distance: 732 });
  });

  it('starts each step where the route turns', async () => {
    expect((await stepsAt(0))?.map(({ at }) => rounded(at))).toEqual(
      (await routesBy('walk'))[0]?.legs[0].path.slice(0, 6).map(rounded)
    );
  });

  it('runs on along a straight street', async () => {
    expect(await stepsOf(0, { longitude: 2.38, latitude: 48.85 })).toEqual([{ turn: 'depart', distance: 2195 }]);
  });
});

describe('the fake engine with a stop', () => {
  it('goes through the stop', async () => {
    const via = { longitude: 2.36, latitude: 48.86 };
    const route = found(await firstValueFrom(staircaseEngine(START, END, 'bike', { at: DEPARTURE, arriveBy: false, via })));
    expect(route.stop?.at).toEqual(via);
  });
});

describe('the fake engine beyond its transit network', () => {
  it('finds no route by transit to a destination beyond its network', async () => {
    expect(await routesBy('transit', { longitude: 2.5, latitude: 48.85 })).toEqual([]);
  });

  it('finds no route by transit from a start beyond its network', async () => {
    expect(
      await firstValueFrom(
        staircaseEngine({ longitude: 2.35, latitude: 48.95 }, END, 'transit', { at: DEPARTURE, arriveBy: false })
      )
    ).toEqual([]);
  });

  it('walks to a destination beyond the transit network', async () => {
    expect(await routesBy('walk', { longitude: 2.5, latitude: 48.85 })).not.toEqual([]);
  });
});
