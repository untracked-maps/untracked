import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import { awaitedTrips, tripAwaitEnds } from './awaited-trip';
import type { TripAsked } from './find-route';

const LUNE: TripAsked = {
  trip: {
    from: { kind: 'position' },
    to: { kind: 'point', name: 'Boulangerie Lune', at: { longitude: 2.36, latitude: 48.86 } }
  },
  mode: undefined
};

const TRIPS = { t: LUNE, n: undefined };

const OPENED = { y: true, n: false };

type Marbles = {
  readonly trips: string;
  readonly opened: string;
};

const expectFrom = (told: typeof awaitedTrips, { trips, opened }: Marbles, expected: string): void =>
  new TestScheduler((actual, wanted) => expect(actual).toEqual(wanted)).run(({ hot, cold, expectObservable }) => {
    expectObservable(told({ trips: hot(trips, TRIPS), opened: cold(opened, OPENED) })).toBe(expected, { w: undefined });
  });

describe('a trip asked for', () => {
  it('is told awaited once it takes long to open', () => {
    expectFrom(awaitedTrips, { trips: 't', opened: 'n' }, '400ms w');
  });

  it('is told awaited only once', () => {
    expectFrom(awaitedTrips, { trips: 't', opened: 'n 999ms y' }, '400ms w');
  });

  it('is not told awaited when it opens at once', () => {
    expectFrom(awaitedTrips, { trips: 't', opened: 'n 99ms y' }, '');
  });

  it('is not told awaited when its screen cannot be loaded', () => {
    expectFrom(awaitedTrips, { trips: 't', opened: 'n 99ms #' }, '');
  });

  it('is not told awaited when it is given up at once', () => {
    expectFrom(awaitedTrips, { trips: 't 99ms n', opened: 'n' }, '');
  });
});

describe('the wait for a trip', () => {
  it('goes on while the trip has not opened', () => {
    expectFrom(tripAwaitEnds, { trips: 't', opened: 'n' }, '');
  });

  it('ends when the trip opens', () => {
    expectFrom(tripAwaitEnds, { trips: 't', opened: 'n-y' }, '--(w|)');
  });

  it('ends when the screen of the trip cannot be loaded', () => {
    expectFrom(tripAwaitEnds, { trips: 't', opened: 'n-#' }, '--(w|)');
  });

  it('ends when the trip is given up', () => {
    expectFrom(tripAwaitEnds, { trips: 't-n', opened: 'n' }, '--(w|)');
  });
});
