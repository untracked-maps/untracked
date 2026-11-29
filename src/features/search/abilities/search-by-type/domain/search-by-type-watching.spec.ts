import { of } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import type { MapArea } from './places-in-area';
import { searchByType } from './search-by-type';

const SEEN: MapArea = {
  center: { longitude: 2.35, latitude: 48.85 },
  bounds: { west: 2.3, south: 48.8, east: 2.4, north: 48.9 }
};

const search = searchByType({ loadPlacesIn: () => of([]) });

const scheduler = (): TestScheduler => new TestScheduler((actual, expected) => expect(actual).toEqual(expected));

describe('streams watched by the search by type', () => {
  it('stop being watched for the choices once nobody watches the search', () => {
    scheduler().run(({ hot, expectObservable, expectSubscriptions }) => {
      const chosen = hot('-b', { b: 'bakeries' } as const);
      expectObservable(search({ chosen, mapView: hot('s', { s: SEEN }) }), '^--!');
      expectSubscriptions(chosen.subscriptions).toBe('^--!');
    });
  });

  it('stop being watched for the position of the visitor once nobody watches the search', () => {
    scheduler().run(({ hot, expectObservable, expectSubscriptions }) => {
      const position = hot('-p', { p: SEEN.center });
      expectObservable(
        search({ chosen: hot('-b', { b: 'bakeries' } as const), mapView: hot('s', { s: SEEN }), position }),
        '^--!'
      );
      expectSubscriptions(position.subscriptions).toBe('^--!');
    });
  });
});
