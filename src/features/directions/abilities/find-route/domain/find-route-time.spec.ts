import { NEVER, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type Directions, findRoute, type TripAsked } from './find-route';
import type { PlanQuery } from './itinerary';
import type { Coordinates, Trip, TripTime } from './trip';

const AT_HOME: Coordinates = { longitude: 2.3499, latitude: 48.853 };
const LUNE: Coordinates = { longitude: 2.36, latitude: 48.86 };
const NOW = new Date('2026-12-07T14:00:00Z');
const LATER = new Date('2026-12-07T17:30:00Z');
const EARLIER = new Date('2026-12-07T13:00:00Z');

const toLune = (when?: TripTime): TripAsked => {
  const trip: Trip = { from: { kind: 'position' }, to: { kind: 'point', name: 'Lune', at: LUNE } };
  return { trip: when === undefined ? trip : { ...trip, when }, mode: undefined };
};

type Watched = { readonly planned: readonly PlanQuery[]; readonly shown: Directions | undefined };

const watched = (asked: TripAsked, times: readonly (TripTime | undefined)[] = []): Watched => {
  const planned: PlanQuery[] = [];
  const seen: Directions[] = [];
  findRoute({
    locate: () => of({ kind: 'located', position: AT_HOME }),
    plan: (from, to, mode, time) => {
      planned.push(time);
      return of([{ departure: time.at, arrival: time.at, distance: 0, legs: [{ mode, path: [from, to] }] }]);
    },
    keptMode: () => of(undefined),
    keptBike: () => of(undefined),
    now: () => NOW
  })({
    trips: of(asked),
    ends: NEVER,
    swaps: NEVER,
    modes: NEVER,
    bikes: NEVER,
    names: NEVER,
    ranks: NEVER,
    details: NEVER,
    departures: NEVER,
    steps: NEVER,
    lineKinds: NEVER,
    times: of(...times),
    stopRemovals: NEVER,
    retries: NEVER,
    guides: NEVER,
    passes: NEVER,
    deviations: NEVER,
    reroutes: NEVER
  }).subscribe((shown) => {
    seen.push(shown);
  });
  return { planned, shown: seen.at(-1) };
};

const askedOf = (asked: TripAsked, times?: readonly (TripTime | undefined)[]): readonly PlanQuery[] =>
  watched(asked, times).planned;

const shownOf = (asked: TripAsked, times: readonly (TripTime | undefined)[]): Directions | undefined =>
  watched(asked, times).shown;

describe('find a route at the time chosen', () => {
  it('plans every mode to leave now at first', () => {
    expect(askedOf(toLune()).map(({ at, arriveBy }) => ({ at, arriveBy }))).toEqual(
      Array.from({ length: 4 }, () => ({ at: NOW, arriveBy: false }))
    );
  });

  it('plans to leave at the time chosen', () => {
    expect(askedOf(toLune(), [{ kind: 'leave', at: LATER }]).at(-1)).toEqual({ at: LATER, arriveBy: false });
  });

  it('plans to arrive at the time chosen', () => {
    expect(askedOf(toLune(), [{ kind: 'arrive', at: LATER }]).at(-1)).toEqual({ at: LATER, arriveBy: true });
  });

  it('plans to leave now for a time already past', () => {
    expect(askedOf(toLune(), [{ kind: 'arrive', at: EARLIER }]).at(-1)).toEqual({ at: NOW, arriveBy: false });
  });

  it('plans to leave now when asked to arrive at the very time it is', () => {
    expect(askedOf(toLune(), [{ kind: 'arrive', at: NOW }]).at(-1)).toEqual({ at: NOW, arriveBy: false });
  });

  it('plans the time of a trip opened again', () => {
    expect(askedOf(toLune({ kind: 'arrive', at: LATER })).at(0)).toEqual({ at: LATER, arriveBy: true });
  });

  it('plans to leave now for a trip opened again at a time past', () => {
    expect(askedOf(toLune({ kind: 'leave', at: EARLIER })).at(0)).toEqual({ at: NOW, arriveBy: false });
  });

  it('shows the time chosen in the trip', () => {
    const shown = shownOf(toLune(), [{ kind: 'leave', at: LATER }]);
    expect(shown?.kind === 'closed' ? undefined : shown?.trip.when).toEqual({ kind: 'leave', at: LATER });
  });

  it('takes the time out of the trip when the visitor leaves now', () => {
    const shown = shownOf(toLune(), [{ kind: 'leave', at: LATER }, undefined]);
    expect(shown?.kind === 'closed' ? undefined : shown).not.toHaveProperty('trip.when');
  });

  it('keeps the time of a trip opened with one', () => {
    const shown = shownOf(toLune({ kind: 'leave', at: LATER }), []);
    expect(shown?.kind === 'closed' ? undefined : shown?.trip.when).toEqual({ kind: 'leave', at: LATER });
  });
});
