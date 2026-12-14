import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Itinerary } from '../../domain/itinerary';
import { staircaseEngine } from './staircase-engine';

const START = { longitude: 2.35, latitude: 48.85 };
const END = { longitude: 2.38, latitude: 48.88 };
const DEPARTURE = new Date('2026-12-07T14:00:00Z');
const MORNING = new Date('2026-12-07T08:20:00Z');
const MINUTE = 60_000;

const found = ([first]: readonly Itinerary[]): Itinerary => first ?? expect.unreachable('no route');

const routesBy = (mode: 'car' | 'walk'): Promise<readonly Itinerary[]> =>
  firstValueFrom(staircaseEngine(START, END, mode, { at: DEPARTURE, arriveBy: false }));

const routeBy = async (mode: 'car' | 'walk'): Promise<Itinerary> => found(await routesBy(mode));

const minutesBy = async (mode: 'car' | 'walk'): Promise<number> => {
  const { departure, arrival } = await routeBy(mode);
  return (arrival.getTime() - departure.getTime()) / MINUTE;
};

describe('a fake route by car in the usual traffic', () => {
  it('drives a quarter slower in moderate traffic', async () => {
    expect(await minutesBy('car')).toBeCloseTo(23.044, 3);
  });

  it('tells the usual traffic of its departure', async () => {
    expect((await routeBy('car')).traffic).toEqual({ kind: 'usual', level: 'moderate', hour: DEPARTURE });
  });

  it('gives the same traffic to its other routes', async () => {
    expect((await routesBy('car')).map(({ traffic }) => traffic?.kind === 'usual' && traffic.level)).toEqual([
      'moderate',
      'moderate',
      'moderate'
    ]);
  });

  it('counts the traffic of the hour it would leave on free-flowing roads to arrive in time', async () => {
    const route = found(await firstValueFrom(staircaseEngine(START, END, 'car', { at: MORNING, arriveBy: true })));
    expect(route.traffic).toEqual({ kind: 'usual', level: 'heavy', hour: new Date('2026-12-07T08:00:00Z') });
  });

  it('counts the free-flowing time through the stop to arrive in time', async () => {
    const route = found(
      await firstValueFrom(
        staircaseEngine(START, END, 'car', { at: MORNING, arriveBy: true, via: { longitude: 2.3734, latitude: 48.8443 } })
      )
    );
    expect(route.traffic).toEqual({ kind: 'usual', level: 'severe', hour: new Date('2026-12-07T07:00:00Z') });
  });

  it('drives on free-flowing roads outside Paris', async () => {
    const route = found(
      await firstValueFrom(
        staircaseEngine({ longitude: 2.36, latitude: 48.936 }, { longitude: 2.455, latitude: 48.79 }, 'car', {
          at: DEPARTURE,
          arriveBy: false
        })
      )
    );
    expect(route.traffic).toEqual({ kind: 'free-flow' });
  });

  it('says nothing of the traffic on foot', async () => {
    expect(await routeBy('walk')).not.toHaveProperty('traffic');
  });

  it('drives both legs in the traffic of the departure', async () => {
    const via = { longitude: 2.3734, latitude: 48.8443 };
    const route = found(await firstValueFrom(staircaseEngine(START, END, 'car', { at: DEPARTURE, arriveBy: false, via })));
    expect((route.arrival.getTime() - route.departure.getTime()) / MINUTE).toBeCloseTo(28.327, 3);
  });
});
