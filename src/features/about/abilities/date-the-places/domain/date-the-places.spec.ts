import { type Observable, of } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import { type Dataset, dateThePlaces } from './date-the-places';

const scheduler = (): TestScheduler => new TestScheduler((actual, expected) => expect(actual).toEqual(expected));

const DATED: Dataset = { '@type': 'Dataset', dateModified: '2026-12-14' };

const dated = (): Observable<Dataset> => of(DATED);

describe('date the places', () => {
  it('asks nothing while « About this map » stays closed', () => {
    scheduler().run(({ cold, hot, expectObservable }) => {
      expectObservable(
        dateThePlaces({ dataset: () => cold('d|', { d: DATED }) })({
          opened: hot('c', { c: false })
        })
      ).toBe('-');
    });
  });

  it('gives the day of the data once « About this map » opens', () => {
    scheduler().run(({ hot, expectObservable }) => {
      expectObservable(dateThePlaces({ dataset: dated })({ opened: hot('c-o', { c: false, o: true }) })).toBe('--(d|)', {
        d: '2026-12-14'
      });
    });
  });

  it('gives no day when the data has none', () => {
    scheduler().run(({ hot, expectObservable }) => {
      expectObservable(dateThePlaces({ dataset: () => of({ '@type': 'Dataset' }) })({ opened: hot('o', { o: true }) })).toBe(
        '(u|)',
        { u: undefined }
      );
    });
  });

  it('gives no day when the data does not answer', () => {
    scheduler().run(({ cold, hot, expectObservable }) => {
      expectObservable(dateThePlaces({ dataset: () => cold('#') })({ opened: hot('o', { o: true }) })).toBe('(u|)', {
        u: undefined
      });
    });
  });

  it('asks the data only once however often « About this map » opens', () => {
    scheduler().run(({ cold, hot, expectObservable, expectSubscriptions }) => {
      const answer = cold('-d|', { d: DATED });
      expectObservable(dateThePlaces({ dataset: () => answer })({ opened: hot('o-o', { o: true }) }));
      expectSubscriptions(answer.subscriptions).toBe('^-!');
    });
  });

  it('gives the day again to whoever looks later', () => {
    scheduler().run(({ hot, expectObservable }) => {
      const day = dateThePlaces({ dataset: dated })({ opened: hot('o', { o: true }) });
      expectObservable(day);
      expectObservable(day, '--^').toBe('--(d|)', { d: '2026-12-14' });
    });
  });
});
