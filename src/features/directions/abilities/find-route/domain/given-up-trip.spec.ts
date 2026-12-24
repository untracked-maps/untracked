import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import type { TripAsked } from './find-route';
import { givenUpTrips, turnedElsewhere } from './given-up-trip';

const LUNE: TripAsked = {
  trip: {
    from: { kind: 'position' },
    to: { kind: 'point', name: 'Boulangerie Lune', at: { longitude: 2.36, latitude: 48.86 } }
  },
  mode: undefined
};

type Helpers = Parameters<Parameters<TestScheduler['run']>[0]>[0];

const running = (run: (helpers: Helpers) => void): void =>
  new TestScheduler((actual, expected) => expect(actual).toEqual(expected)).run(run);

type Marbles = {
  readonly asked: string;
  readonly elsewhere: string;
  readonly directing?: string;
};

const expectGivenUp = ({ asked, elsewhere, directing = 'n' }: Marbles, expected: string): void =>
  running(({ hot, cold, expectObservable }) => {
    expectObservable(
      givenUpTrips({
        trips: hot(asked, { t: LUNE, n: undefined }),
        directing: cold(directing, { y: true, n: false }),
        elsewhere: hot(elsewhere)
      })
    ).toBe(expected, { g: undefined });
  });

describe('a trip asked for that has not opened yet', () => {
  it('is given up when the visitor turns elsewhere', () => {
    expectGivenUp({ asked: 't', elsewhere: '--x' }, '--g');
  });

  it('is given up once, however often the visitor turns elsewhere', () => {
    expectGivenUp({ asked: 't', elsewhere: '--xx' }, '--g');
  });

  it('is given up when it is asked again after it was given up', () => {
    expectGivenUp({ asked: 't--nt', elsewhere: '--x--x' }, '--g--g');
  });

  it('is kept while the visitor stays where they are', () => {
    expectGivenUp({ asked: '-t', elsewhere: 'x' }, '');
  });
});

describe('what the visitor does without a trip on its way', () => {
  it('gives nothing up once the trip has opened', () => {
    expectGivenUp({ asked: 't', elsewhere: '--x', directing: 'ny' }, '');
  });

  it('gives nothing up while no trip is asked for', () => {
    expectGivenUp({ asked: 'n', elsewhere: '--x' }, '');
  });
});

const expectElsewhere = (sheet: string, opened: string, expected: string): void =>
  running(({ hot, expectObservable }) => {
    expectObservable(
      turnedElsewhere({ sheet: hot(sheet, { a: 'flore', b: 'louvre', n: undefined }), opened: hot(opened) })
    ).toBe(expected, { e: undefined });
  });

describe('turning elsewhere', () => {
  it('is closing the sheet shown', () => {
    expectElsewhere('a-n', '', '--e');
  });

  it('is showing the sheet of something else', () => {
    expectElsewhere('a-b', '', '--e');
  });

  it('is opening anything else', () => {
    expectElsewhere('a', '--o', '--e');
  });

  it('is not showing a first sheet, which comes with the trip', () => {
    expectElsewhere('n-a', '', '');
  });

  it('is not showing the same sheet again', () => {
    expectElsewhere('a-a', '', '');
  });
});
