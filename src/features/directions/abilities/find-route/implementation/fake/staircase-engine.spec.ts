import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Mode } from '../../../../domain/mode';
import type { Itinerary } from '../../domain/itinerary';
import type { Coordinates } from '../../domain/trip';
import { staircaseEngine } from './staircase-engine';

const START = { longitude: 2.35, latitude: 48.85 };
const END = { longitude: 2.38, latitude: 48.88 };
const DEPARTURE = new Date('2026-12-07T14:00:00Z');
const MINUTE = 60_000;

const rounded = ({ longitude, latitude }: Coordinates): Coordinates => ({
  longitude: Number(longitude.toFixed(9)),
  latitude: Number(latitude.toFixed(9))
});

const routeBy = (mode: Mode): Promise<Itinerary> => firstValueFrom(staircaseEngine(START, END, mode, DEPARTURE));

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
    expect((await routeBy('bike')).departure).toBe(DEPARTURE);
  });

  it('walks at 80 metres a minute', async () => {
    expect(await minutesBy('walk')).toBeCloseTo(69.131, 3);
  });

  it('rides at 250 metres a minute', async () => {
    expect(await minutesBy('bike')).toBeCloseTo(22.122, 3);
  });

  it('drives at 300 metres a minute', async () => {
    expect(await minutesBy('car')).toBeCloseTo(18.435, 3);
  });
});

describe('a fake route by transit', () => {
  it('walks to the first corner, rides to the last, then walks', async () => {
    expect((await routeBy('transit')).legs.map(({ mode, path }) => [mode, path.length])).toEqual([
      ['walk', 2],
      ['transit', 5],
      ['walk', 2]
    ]);
  });

  it('starts its ride where the walk ends', async () => {
    const [walk, ride] = (await routeBy('transit')).legs;
    expect(ride?.path[0]).toEqual(walk.path[1]);
  });

  it('ends its ride where the last walk starts', async () => {
    const [, ride, walk] = (await routeBy('transit')).legs;
    expect(ride?.path.at(-1)).toEqual(walk?.path[0]);
  });

  it('rides at 330 metres a minute, walks at 80, and waits 4 minutes', async () => {
    expect(await minutesBy('transit')).toBeCloseTo(38.218, 3);
  });

  it('measures the length of its walks and its ride', async () => {
    expect((await routeBy('transit')).distance).toBe(5531);
  });
});
