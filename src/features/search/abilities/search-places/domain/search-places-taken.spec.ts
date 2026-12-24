import { ignoreElements, merge, NEVER, type Observable, of } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import type { Found } from '../../../domain/found';
import type { Place } from '../../../domain/place';
import { onlineAnswers } from './online-answers';
import { type LoadOnline, searchPlaces } from './search-places';

const place = (id: string, name: string): Place => ({
  id,
  name,
  kind: 'attraction',
  address: { postalCode: '75001', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.34, latitude: 48.86 },
  fame: 0
});

const TOWER = place('tower', 'Tour Eiffel');
const TOWER_SHOP = place('tower-shop', 'Tour Eiffel Souvenirs');
const CHAPEL = place('chapel', 'Sainte-Chapelle');
const ONLINE = place('N1', 'Tour Oubliée');

const answers: ReadonlyMap<string, readonly Found[]> = new Map([
  ['tour', [TOWER, TOWER_SHOP]],
  ['chapelle', [CHAPEL]]
]);

const scheduler = (): TestScheduler => new TestScheduler((actual, expected) => expect(actual).toEqual(expected));

type Typed = { readonly query: string; readonly taking: string; readonly loadOnline?: LoadOnline };

const TEXTS = { t: 'tour', c: 'chapelle', s: ' tour ', o: 'oublie' };

const takenOf =
  ({ hot }: Pick<Parameters<Parameters<TestScheduler['run']>[0]>[0], 'hot'>) =>
  ({ query, taking, loadOnline }: Typed): Observable<Found> => {
    const { states, taken } = searchPlaces({
      loadPlaces: () => of([]),
      indexPlaces: () => of((typed) => answers.get(typed) ?? []),
      loadBearing: () => of(() => () => true),
      ...(loadOnline === undefined ? {} : { loadOnline })
    })({ wake: of(undefined), query: hot(query, TEXTS), mapView: NEVER, taking: hot(taking, TEXTS) });
    return merge(states.pipe(ignoreElements()), taken);
  };

describe('the first place found, taken on Enter', () => {
  it('is the first of the places shown', () => {
    scheduler().run((helpers) => {
      helpers.expectObservable(takenOf(helpers)({ query: 't', taking: '1s t' })).toBe('1s p', { p: TOWER });
    });
  });

  it('is taken once the places arrive', () => {
    scheduler().run((helpers) => {
      helpers.expectObservable(takenOf(helpers)({ query: 't', taking: 't' })).toBe('250ms p', { p: TOWER });
    });
  });

  it('is taken once for each Enter', () => {
    scheduler().run((helpers) => {
      helpers.expectObservable(takenOf(helpers)({ query: 't 999ms c', taking: '500ms t' })).toBe('500ms p', { p: TOWER });
    });
  });

  it('is never one of the text typed before', () => {
    scheduler().run((helpers) => {
      helpers.expectObservable(takenOf(helpers)({ query: 't 999ms c', taking: '1s c' })).toBe('1250ms p', { p: CHAPEL });
    });
  });

  it('is none once another text is typed before the places arrive', () => {
    scheduler().run((helpers) => {
      helpers.expectObservable(takenOf(helpers)({ query: 't 99ms c', taking: 't' })).toBe('');
    });
  });

  it('ignores the spaces around the text', () => {
    scheduler().run((helpers) => {
      helpers.expectObservable(takenOf(helpers)({ query: 's', taking: '1s s' })).toBe('1s p', { p: TOWER });
    });
  });

  it('is the one found online when the device knows none', () => {
    scheduler().run((helpers) => {
      const loadOnline: LoadOnline = () => of(onlineAnswers({ searchOnline: () => of([ONLINE]), covers: () => true }));
      helpers.expectObservable(takenOf(helpers)({ query: 'o', taking: '1s o', loadOnline })).toBe('1s p', { p: ONLINE });
    });
  });

  it('is none when no place is asked for', () => {
    scheduler().run((helpers) => {
      helpers
        .expectObservable(
          searchPlaces({
            loadPlaces: () => of([]),
            indexPlaces: () => of(() => [TOWER]),
            loadBearing: () => of(() => () => true)
          })({
            wake: of(undefined),
            query: helpers.hot('t', TEXTS),
            mapView: NEVER
          }).taken
        )
        .toBe('|');
    });
  });
});
