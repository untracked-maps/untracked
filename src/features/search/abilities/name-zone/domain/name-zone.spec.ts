import { type Observable, of, throwError } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import type { Where } from '../../../domain/zone';
import { type LoadWhereFinder, nameZone } from './name-zone';
import type { FindWhere } from './where';

const UNKNOWN: Where = { what: 'pizza', unknown: 'rennes' };

const findWhere: FindWhere = (query) => (query === 'pizza à rennes' ? UNKNOWN : undefined);

const scheduler = (): TestScheduler => new TestScheduler((actual, expected) => expect(actual).toEqual(expected));

const namedWith = (loadWhereFinder: LoadWhereFinder, query: Observable<string>): Observable<Where | undefined> =>
  nameZone({ loadWhereFinder })({ wake: of(undefined), query });

describe('zone named in a search', () => {
  it('is none before the visitor types', () => {
    scheduler().run(({ cold, expectObservable }) => {
      expectObservable(namedWith(() => of(findWhere), cold('--'))).toBe('n', { n: undefined });
    });
  });

  it('is the place the visitor names', () => {
    scheduler().run(({ cold, expectObservable }) => {
      expectObservable(namedWith(() => of(findWhere), cold('-q', { q: 'pizza à rennes' }))).toBe('nw', {
        n: undefined,
        w: UNKNOWN
      });
    });
  });

  it('is none when the zones cannot be loaded', () => {
    scheduler().run(({ cold, expectObservable }) => {
      expectObservable(
        namedWith(() => throwError(() => new Error('The places file answered 500.')), cold('-q', { q: 'pizza à rennes' }))
      ).toBe('nn', { n: undefined });
    });
  });

  it('is found once the zones missed are asked again, when the search wakes again', () => {
    scheduler().run(({ cold, expectObservable }) => {
      const answers = ['#', 'f'];
      const loadWhereFinder: LoadWhereFinder = () => cold(answers.shift() ?? '#', { f: findWhere });
      expectObservable(
        nameZone({ loadWhereFinder })({ wake: cold('w--w', { w: undefined }), query: cold('-q', { q: 'pizza à rennes' }) })
      ).toBe('nn-w', { n: undefined, w: UNKNOWN });
    });
  });
});

describe('zone named while watched', () => {
  it('stops reading the search once nobody watches', () => {
    scheduler().run(({ cold, expectObservable, expectSubscriptions }) => {
      const query$ = cold('-q', { q: 'pizza à rennes' });
      const named$ = namedWith(() => of(findWhere), query$);
      expectObservable(named$, '^--!');
      expectObservable(named$, '^--!');
      expectSubscriptions(query$.subscriptions).toBe('^--!');
    });
  });
});
