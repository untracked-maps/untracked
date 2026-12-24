import { type Observable, of } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import type { LoadPlaces, Place } from '../../../domain/place';
import { bearsEveryWord } from './bearing';
import { searchPlaces } from './search-places';

const ORSAY: Place = {
  id: 'orsay',
  name: 'Musée d’Orsay',
  kind: 'museum',
  address: { postalCode: '75007', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.3266, latitude: 48.86 },
  fame: 0
};

type Helpers = Parameters<Parameters<TestScheduler['run']>[0]>[0];

type Search = ReturnType<ReturnType<typeof searchPlaces>>;

const running = (run: (helpers: Helpers) => void): void =>
  new TestScheduler((actual, expected) => expect(actual).toEqual(expected)).run(run);

const answering =
  ({ cold }: Helpers, answers: string[]): LoadPlaces =>
  (): Observable<readonly Place[]> =>
    cold(answers.shift() ?? '#', { p: [ORSAY] });

const searchIn = ({ hot }: Helpers, loadPlaces: LoadPlaces, query: string, entered = ''): Search =>
  searchPlaces({ loadPlaces, indexPlaces: () => of(() => [ORSAY]), loadBearing: () => of(bearsEveryWord) })({
    wake: of(undefined),
    query: hot(query, { a: 'orsa', b: 'orsay' }),
    mapView: of(),
    entered: hot(entered, { e: 'orsay' })
  });

const kindsIn = (helpers: Helpers, answers: string[], query: string): readonly string[] => {
  const kinds: string[] = [];
  searchIn(helpers, answering(helpers, answers), query).states.subscribe(({ kind }) => {
    kinds.push(kind);
  });
  helpers.flush();
  return kinds;
};

describe('the places missed by the search', () => {
  it('are asked again for the next text typed', () => {
    running((helpers) => {
      expect(kindsIn(helpers, ['#', '#', 'p'], '-a 299ms b')).toEqual([
        'idle',
        'searching',
        'unavailable',
        'searching',
        'found'
      ]);
    });
  });

  it('are asked again for a text typed after they were missed ahead of it', () => {
    running((helpers) => {
      expect(kindsIn(helpers, ['#', 'p'], '-b')).toEqual(['idle', 'searching', 'found']);
    });
  });

  it('are asked again on Enter', () => {
    running((helpers) => {
      const { states, entered } = searchIn(helpers, answering(helpers, ['#', 'p']), '', '-e');
      states.subscribe();

      helpers.expectObservable(entered).toBe('-o', { o: { kind: 'opened', found: ORSAY } });
    });
  });

  it('are not asked again while the visitor does nothing', () => {
    running((helpers) => {
      const answers = ['#', '#', 'p'];
      kindsIn(helpers, answers, '-b 60s -');

      expect(answers).toEqual(['p']);
    });
  });
});
