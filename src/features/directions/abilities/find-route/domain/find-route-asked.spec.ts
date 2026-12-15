import { BehaviorSubject, NEVER, of, Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Mode } from '../../../domain/mode';
import { type Directions, findRoute, type TripAsked } from './find-route';
import type { Coordinates, Endpoint } from './trip';

type Overrides = Partial<Parameters<typeof findRoute>[0] & Parameters<ReturnType<typeof findRoute>>[0]>;

const AT_HOME: Coordinates = { longitude: 2.3499, latitude: 48.853 };
const LUNE: Coordinates = { longitude: 2.36, latitude: 48.86 };
const LYON: Coordinates = { longitude: 2.3734, latitude: 48.8443 };
const LUNE_END: Endpoint = { kind: 'point', name: 'Boulangerie Lune', at: LUNE };
const NAME = '12 Rue de Tolbiac';

const toLune = (mode?: Mode): TripAsked => ({ trip: { from: { kind: 'position' }, to: LUNE_END }, mode });

const watched = (overrides: Overrides): readonly Directions[] => {
  const seen: Directions[] = [];
  findRoute({
    locate: () => of({ kind: 'located', position: AT_HOME }),
    plan: (from, to, mode, { at: departure }) =>
      of([{ departure, arrival: departure, distance: 0, legs: [{ mode, path: [from, to] }] }]),
    keptMode: () => of(undefined),
    keptBike: () => of(undefined),
    now: () => new Date(0),
    ...overrides
  })({
    trips: of(toLune()),
    retries: NEVER,
    guides: NEVER,
    passes: NEVER,
    deviations: NEVER,
    reroutes: NEVER,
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
    times: NEVER,
    stopRemovals: NEVER,
    ...overrides
  }).subscribe((shown) => {
    seen.push(shown);
  });
  return seen;
};

const lastOf = (overrides: Overrides): Directions | undefined => watched(overrides).at(-1);

describe('find a route by the mode asked', () => {
  it('opens on the mode asked', () => {
    expect(lastOf({ keptMode: () => of('bike'), trips: of(toLune('transit')) })).toMatchObject({ mode: 'transit' });
  });

  it('shows the mode chosen after the mode asked', () => {
    expect(lastOf({ trips: of(toLune('transit')), modes: of('car') })).toMatchObject({ mode: 'car' });
  });

  it('keeps the mode chosen while a mode was asked', () => {
    const trips = new BehaviorSubject<TripAsked | undefined>(toLune('walk'));
    const modes = new Subject<Mode>();
    const seen = watched({ keptMode: () => of('bike'), trips, modes });
    modes.next('car');
    trips.next(undefined);
    trips.next(toLune());
    expect(seen.at(-1)).toMatchObject({ mode: 'car' });
  });

  it('leaves the mode kept when a mode was asked', () => {
    const trips = new BehaviorSubject<TripAsked | undefined>(toLune('walk'));
    const seen = watched({ keptMode: () => of('bike'), trips });
    trips.next(toLune());
    expect(seen.at(-1)).toMatchObject({ mode: 'bike' });
  });
});

describe('find a route to a spot named later', () => {
  it('names the destination at the spot', () => {
    expect(lastOf({ names: of({ name: NAME, at: LUNE }) })).toMatchObject({ trip: { to: { name: NAME } } });
  });

  it('names the start at the spot', () => {
    const trips = of({
      trip: { from: { kind: 'point', name: 'Gare de Lyon', at: LYON }, to: LUNE_END },
      mode: undefined
    } as const);
    expect(lastOf({ trips, names: of({ name: NAME, at: LYON }) })).toMatchObject({ trip: { from: { name: NAME } } });
  });

  it('leaves a point elsewhere in longitude', () => {
    const names = of({ name: NAME, at: { longitude: LYON.longitude, latitude: LUNE.latitude } });
    expect(lastOf({ names })).toMatchObject({ trip: { to: { name: 'Boulangerie Lune' } } });
  });

  it('leaves a point elsewhere in latitude', () => {
    const names = of({ name: NAME, at: { longitude: LUNE.longitude, latitude: LYON.latitude } });
    expect(lastOf({ names })).toMatchObject({ trip: { to: { name: 'Boulangerie Lune' } } });
  });

  it('keeps the name of the destination when another spot is named', () => {
    const names = of({ name: NAME, at: LUNE }, { name: 'Gare de Lyon', at: LYON });
    expect(lastOf({ names })).toMatchObject({ trip: { to: { name: NAME } } });
  });

  it('names the destination with the latest name of its spot', () => {
    const names = of({ name: 'Rue', at: LUNE }, { name: NAME, at: LUNE });
    expect(lastOf({ names })).toMatchObject({ trip: { to: { name: NAME } } });
  });

  it('leaves the position of the visitor', () => {
    expect(lastOf({ names: of({ name: NAME, at: AT_HOME }) })).toMatchObject({ trip: { from: { kind: 'position' } } });
  });

  it('does not compute the routes again when the spot is named', () => {
    const computed: Mode[] = [];
    watched({
      plan: (from, to, mode, { at: departure }) => {
        computed.push(mode);
        return of([{ departure, arrival: departure, distance: 0, legs: [{ mode, path: [from, to] }] }]);
      },
      names: of({ name: NAME, at: LUNE })
    });
    expect(computed).toEqual(['walk', 'bike', 'transit', 'car']);
  });
});
