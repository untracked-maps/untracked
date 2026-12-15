import { NEVER, type Observable, of, throwError } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type Directions, findRoute } from './find-route';
import type { Guidance } from './guidance';
import type { Itinerary } from './itinerary';
import type { Coordinates } from './trip';

const GARE: Coordinates = { longitude: 2.37, latitude: 48.84 };
const LUNE: Coordinates = { longitude: 2.37, latitude: 48.85 };
const NOW = new Date('2026-12-15T11:30:00Z');
const MINUTE = 60_000;

type Answer = 'found' | 'none' | 'down' | 'pending';

type Guided = Partial<Extract<Guidance, { readonly kind: 'guided' }>>;

const walk = (from: Coordinates, to: Coordinates, minutes: number, distance: number): Itinerary => ({
  departure: NOW,
  arrival: new Date(NOW.getTime() + minutes * MINUTE),
  distance,
  legs: [{ mode: 'walk', path: [from, to] }]
});

const answerOf = (answer: Answer, from: Coordinates, to: Coordinates): Observable<readonly Itinerary[]> => {
  if (answer === 'down') {
    return throwError(() => new Error('The service does not answer'));
  }
  if (answer === 'pending') {
    return NEVER;
  }
  return answer === 'none' ? of([]) : of([walk(from, to, 9, 640)], [walk(from, to, 3, 1)]);
};

const shownAfter = (answer: Answer): Directions | undefined => {
  const seen: Directions[] = [];
  findRoute({
    locate: () => NEVER,
    plan: (from, to) => (from === GARE ? of([walk(from, to, 20, 1500)]) : answerOf(answer, from, to)),
    keptMode: () => of('walk'),
    keptBike: () => of(undefined),
    now: () => NOW
  })({
    ...{ ends: NEVER, swaps: NEVER, modes: NEVER, bikes: NEVER, names: NEVER, ranks: NEVER, details: NEVER, retries: NEVER },
    ...{ stopRemovals: NEVER, times: NEVER, lineKinds: NEVER, steps: NEVER, departures: NEVER, passes: NEVER },
    ...{ guides: of(true), deviations: of(undefined), reroutes: of(undefined) },
    trips: of({
      trip: { from: { kind: 'point', name: 'Gare', at: GARE }, to: { kind: 'point', name: 'Lune', at: LUNE } },
      mode: 'walk'
    })
  }).subscribe({
    next: (shown) => {
      seen.push(shown);
    }
  });
  return seen.at(-1);
};

const guidedAfter = (answer: Answer): Guided => {
  const shown = shownAfter(answer);
  const guidance = shown?.kind === 'routed' ? shown.guidance : undefined;
  return guidance?.kind === 'guided' ? guidance : {};
};

describe('the guidance once a new route is found', () => {
  it('follows the first route found', () => {
    expect(guidedAfter('found').route?.distance).toBe(640);
  });

  it('starts again at its first step', () => {
    expect(guidedAfter('found').current).toBe(0);
  });

  it('puts the visitor back on the route', () => {
    expect(guidedAfter('found').off).toBeUndefined();
  });

  it('tells nothing of the request any more', () => {
    expect(guidedAfter('found').rerouting).toBeUndefined();
  });

  it('arrives at the time it was asked plus its length', () => {
    expect(guidedAfter('found').arrival).toEqual(new Date(NOW.getTime() + 9 * MINUTE));
  });

  it('leaves the route of the directions as it was', () => {
    const shown = shownAfter('found');
    expect(shown?.kind === 'routed' ? shown.routes.walk?.distance : undefined).toBe(1500);
  });
});

describe('the guidance while no new route comes', () => {
  it('tells the service is asked', () => {
    expect(guidedAfter('pending').rerouting).toBe('asking');
  });

  it('tells the service found none', () => {
    expect(guidedAfter('none').rerouting).toBe('none');
  });

  it('tells the service did not answer', () => {
    expect(guidedAfter('down').rerouting).toBe('down');
  });

  it('keeps the visitor off the route', () => {
    expect(guidedAfter('down').off).toBeDefined();
  });

  it('keeps its route', () => {
    expect(guidedAfter('none').route?.distance).toBe(1500);
  });
});
