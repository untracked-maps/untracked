import { type Observable, of } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import type { Found } from '../../../domain/found';
import type { Coordinates, Place } from '../../../domain/place';
import type { Where } from '../../../domain/zone';
import { bearsEveryWord } from './bearing';
import type { Entered } from './entered-search';
import { searchPlaces } from './search-places';
import type { FindPlaces } from './search-state';

const place = (id: string, longitude: number): Place => ({
  id,
  name: 'Pharmacie Orsay',
  kind: 'pharmacy',
  address: { postalCode: '75001', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude, latitude: 48.86 },
  fame: 0
});

const ORSAY = place('orsay', 2.3266);
const ORSAY_SOUTH = place('orsay-south', 2.1873);
const SOUTH: { readonly center: Coordinates } = { center: { longitude: 2.19, latitude: 48.7 } };

const findingFrom: FindPlaces = (_query, { longitude }): readonly Found[] =>
  longitude < 2.3 ? [ORSAY_SOUTH] : [ORSAY, ORSAY_SOUTH];

const scheduler = (): TestScheduler => new TestScheduler((actual, expected) => expect(actual).toEqual(expected));

type Inputs = {
  readonly entered: string;
  readonly typed?: string;
  readonly mapView?: string;
  readonly loadPlaces?: () => Observable<readonly Place[]>;
  readonly where?: Where;
};

const enteredOf =
  ({ hot, cold }: Pick<Parameters<Parameters<TestScheduler['run']>[0]>[0], 'hot' | 'cold'>) =>
  ({
    entered,
    typed = 'orsay',
    mapView = '',
    loadPlaces = (): Observable<readonly Place[]> => of([]),
    where
  }: Inputs): Observable<Entered> =>
    searchPlaces({ loadPlaces, indexPlaces: () => of(findingFrom), loadBearing: () => of(bearsEveryWord) })({
      wake: of(undefined),
      query: of(typed),
      mapView: cold(mapView, { s: SOUTH }),
      entered: hot(entered, { e: typed }),
      where: of(where)
    }).entered;

const LISTED: Entered = { kind: 'listed', query: 'orsay', places: [ORSAY, ORSAY_SOUTH] };

describe('enter in the search', () => {
  it('lists the places at once, without waiting for the suggestions', () => {
    scheduler().run((helpers) => {
      helpers.expectObservable(enteredOf(helpers)({ entered: '-e' })).toBe('-l', { l: LISTED });
    });
  });

  it('ignores a text under two characters', () => {
    scheduler().run((helpers) => {
      helpers.expectObservable(enteredOf(helpers)({ entered: '-e', typed: 'o' })).toBe('');
    });
  });

  it('ignores the spaces around a text too short', () => {
    scheduler().run((helpers) => {
      helpers.expectObservable(enteredOf(helpers)({ entered: '-e', typed: ' o ' })).toBe('');
    });
  });

  it('does nothing while the places cannot be loaded', () => {
    scheduler().run((helpers) => {
      helpers.expectObservable(enteredOf(helpers)({ entered: '-e', loadPlaces: () => helpers.cold('#') })).toBe('');
    });
  });

  it('searches from the centre of the map', () => {
    scheduler().run((helpers) => {
      helpers
        .expectObservable(enteredOf(helpers)({ entered: '-e', mapView: 's' }))
        .toBe('-o', { o: { kind: 'opened', found: ORSAY_SOUTH } });
    });
  });

  it('opens the single place of the zone named', () => {
    scheduler().run((helpers) => {
      helpers
        .expectObservable(
          enteredOf(helpers)({
            entered: '-e',
            typed: 'orsay 7e',
            where: {
              what: 'orsay',
              zone: {
                name: 'Paris 7e Arrondissement',
                center: { longitude: 2.32, latitude: 48.86 },
                bounds: { west: 2.3, south: 48.85, east: 2.34, north: 48.87 }
              }
            }
          })
        )
        .toBe('-o', { o: { kind: 'opened', found: ORSAY } });
    });
  });
});
