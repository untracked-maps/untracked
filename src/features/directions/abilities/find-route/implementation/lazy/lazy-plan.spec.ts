import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { lazyPlan } from './lazy-plan';

describe('the fake directions service, loaded on demand', () => {
  it('answers a route between the two points asked', async () => {
    const start = { longitude: 2.35, latitude: 48.85 };
    const end = { longitude: 2.36, latitude: 48.86 };
    const [route] = await firstValueFrom(
      lazyPlan(start, end, 'walk', { at: new Date('2026-12-07T14:00:00Z'), arriveBy: false })
    );
    expect([route?.legs[0].path[0], route?.legs[0].path.at(-1)]).toEqual([start, end]);
  });
});
