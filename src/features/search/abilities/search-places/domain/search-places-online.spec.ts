import { map, type Observable, of, throwError, timer } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import type { CategoryKey } from '../../../domain/categories';
import type { Found } from '../../../domain/found';
import type { Coordinates, Place } from '../../../domain/place';
import type { Where } from '../../../domain/zone';
import { bearsEveryWord } from './bearing';
import { type AskOnline, onlineAnswers } from './online-answers';
import { type LoadOnline, searchPlaces } from './search-places';
import type { SearchState } from './search-state';

const CENTRE: Coordinates = { longitude: 2.3522, latitude: 48.8566 };

const place = (id: string, name: string, longitude = CENTRE.longitude, latitude = CENTRE.latitude): Place => ({
  id,
  name,
  kind: 'museum',
  address: { postalCode: '75008', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude, latitude },
  fame: 0
});

const GRAND_PALAIS = place('grand-palais', 'Grand Palais');
const MISSPELT = place('grand-palis', 'Grand Palis');
const PETIT_PALAIS = place('N1', 'Petit Palais', 2.3149, 48.866);

type Options = {
  readonly local?: readonly Found[];
  readonly online?: Observable<readonly Found[]>;
  readonly covered?: boolean;
  readonly typed?: string;
  readonly category?: CategoryKey;
  readonly where?: Where;
  readonly loadOnline?: LoadOnline;
};

const statesOf = ({
  local = [GRAND_PALAIS],
  online = of([PETIT_PALAIS]),
  covered = true,
  typed = 'grand palais',
  category,
  where,
  loadOnline = (): Observable<AskOnline> => of(onlineAnswers({ searchOnline: () => online, covers: () => covered }))
}: Options): readonly SearchState[] => {
  const told: SearchState[] = [];
  new TestScheduler((actual, expected) => expect(actual).toEqual(expected)).run(({ cold, flush }) => {
    searchPlaces({
      loadPlaces: () => of([]),
      indexPlaces: () => of(() => local),
      loadBearing: () => of(bearsEveryWord),
      loadOnline
    })({
      wake: of(undefined),
      query: cold('-q', { q: typed }),
      mapView: of({ center: CENTRE }),
      category: of(category),
      where: of(where)
    }).states.subscribe((state) => {
      told.push(state);
    });
    flush();
  });
  return told;
};

const lastOf = (options: Options): SearchState | undefined => statesOf(options).at(-1);

const namesOf = (state: SearchState | undefined): readonly string[] =>
  state?.kind === 'found' ? state.places.map(({ id }) => id) : [];

const ZONE: Where = {
  what: 'grand palais',
  zone: { name: '8e', center: CENTRE, bounds: { west: 2.3, south: 48.8, east: 2.4, north: 48.9 } }
};

describe('search places, with the places found online', () => {
  it('shows the places of the app before the online answer', () => {
    expect(namesOf(statesOf({ online: timer(1000).pipe(map(() => [PETIT_PALAIS])) }).at(-2))).toEqual(['grand-palais']);
  });
  it('tells the search is on its way while neither the app nor the online search found anything', () => {
    expect(statesOf({ local: [], online: timer(1000).pipe(map(() => [PETIT_PALAIS])) }).at(-2)).toEqual({
      kind: 'searching',
      query: 'grand palais'
    });
  });
  it('shows the places found online when the app finds nothing', () => {
    expect(namesOf(lastOf({ local: [] }))).toEqual(['N1']);
  });
  it('tells nothing is found when the online search finds nothing either', () => {
    expect(lastOf({ local: [], online: of([]) })).toEqual({ kind: 'not-found', query: 'grand palais' });
  });
  it('adds the places found online after the places that bear every word', () => {
    expect(namesOf(lastOf({}))).toEqual(['grand-palais', 'N1']);
  });
  it('adds the places found online last when one place of the app bears every word', () => {
    expect(namesOf(lastOf({ local: [MISSPELT, GRAND_PALAIS] }))).toEqual(['grand-palis', 'grand-palais', 'N1']);
  });
  it('puts the places found online first when the app finds the name only misspelt', () => {
    expect(namesOf(lastOf({ local: [MISSPELT] }))).toEqual(['N1', 'grand-palis']);
  });
});

describe('search places, when the online search fails or is not asked', () => {
  it('keeps the places of the app when the online search fails', () => {
    expect(lastOf({ online: throwError(() => new Error('503')) })).toEqual({
      kind: 'found',
      query: 'grand palais',
      places: [GRAND_PALAIS],
      from: CENTRE,
      brand: undefined,
      online: 'failed'
    });
  });
  it('tells nothing is found and the online search failed', () => {
    expect(lastOf({ local: [], online: throwError(() => new Error('503')) })).toEqual({
      kind: 'not-found',
      query: 'grand palais',
      online: 'failed'
    });
  });
  it('tells the online search failed when it cannot be loaded', () => {
    expect(lastOf({ loadOnline: () => throwError(() => new Error('The chunk did not load.')) })).toMatchObject({
      online: 'failed'
    });
  });
  it('asks nothing online for a category', () => {
    expect(namesOf(lastOf({ category: 'museums' }))).toEqual(['grand-palais']);
  });
  it('asks nothing online for a zone', () => {
    expect(namesOf(lastOf({ where: ZONE }))).toEqual(['grand-palais']);
  });

  it('tells nothing of a zone when it finds nothing there either', () => {
    expect(lastOf({ local: [], where: ZONE })).toEqual({ kind: 'not-found', query: 'grand palais' });
  });

  it('asks online for a place the app does not know near a zone', () => {
    expect(namesOf(lastOf({ where: { what: 'grand palais', unknown: 'trocadero' } }))).toEqual(['grand-palais', 'N1']);
  });
});

describe('search places, when nothing listens any more', () => {
  it('stops reading the text typed', () => {
    new TestScheduler((actual, expected) => expect(actual).toEqual(expected)).run(
      ({ cold, expectObservable, expectSubscriptions }) => {
        const query = cold('-q', { q: 'grand palais' });
        const { states } = searchPlaces({
          loadPlaces: () => of([]),
          indexPlaces: () => of(() => [GRAND_PALAIS]),
          loadBearing: () => of(bearsEveryWord)
        })({ wake: of(undefined), query, mapView: of({ center: CENTRE }) });
        expectObservable(states, '^--!');
        expectSubscriptions(query.subscriptions).toBe('^--!');
      }
    );
  });
});
