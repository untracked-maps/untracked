import { lastValueFrom, of, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type Followed, type GuidanceEnd, guidanceEnds } from './guidance-ends';
import type { Trip } from './trip';

const TRIP: Trip = {
  from: { kind: 'position' },
  to: { kind: 'point', name: 'Café des Lilas', at: { longitude: 2.392, latitude: 48.877 }, id: 'fake-paris-0047' }
};

const ROUTED: Followed = { kind: 'routed', trip: TRIP };

const READY: Followed = { ...ROUTED, guidance: { kind: 'ready' } };

const GUIDED: Followed = { ...ROUTED, guidance: { kind: 'guided', arrived: false } };

const ARRIVED: Followed = { ...ROUTED, guidance: { kind: 'guided', arrived: true } };

const CLOSED: Followed = { kind: 'closed' };

const endsOf = (...shown: readonly Followed[]): Promise<readonly GuidanceEnd[]> =>
  lastValueFrom(guidanceEnds(of(...shown)).pipe(toArray()));

describe('the ends of a guidance', () => {
  it('end arrived at the destination when the visitor confirms the arrival', async () => {
    expect(await endsOf(READY, GUIDED, ARRIVED)).toEqual([{ to: TRIP.to, arrived: true }]);
  });

  it('end not arrived when the guidance stops before the arrival', async () => {
    expect(await endsOf(GUIDED, READY)).toEqual([{ to: TRIP.to, arrived: false }]);
  });

  it('end again when the guidance stops after the arrival', async () => {
    expect(await endsOf(GUIDED, ARRIVED, ARRIVED, READY)).toEqual([
      { to: TRIP.to, arrived: true },
      { to: TRIP.to, arrived: true }
    ]);
  });

  it('end when the directions close during the guidance', async () => {
    expect(await endsOf(GUIDED, CLOSED)).toEqual([{ to: TRIP.to, arrived: false }]);
  });

  it('do not end while the guidance goes on', async () => {
    expect(await endsOf(READY, GUIDED, GUIDED)).toEqual([]);
  });

  it('do not end without a guidance', async () => {
    expect(await endsOf(CLOSED, ROUTED, READY, CLOSED)).toEqual([]);
  });
});
