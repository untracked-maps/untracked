import { of, ReplaySubject } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import { type Basemap, chooseBasemap } from './choose-basemap';

const scheduler = (): TestScheduler => new TestScheduler((actual, expected) => expect(actual).toEqual(expected));

const PHOTOS = 'aerial photos';

describe('choose basemap', () => {
  it('draws no imagery on the plan', () => {
    scheduler().run(({ cold, expectObservable }) => {
      const { satelliteImagery } = chooseBasemap({
        chosenBasemap: () => cold('p', { p: 'plan' }),
        loadSatelliteImagery: () => cold('i', { i: PHOTOS })
      })({ bikeRoute: of(false) });

      expectObservable(satelliteImagery).toBe('n', { n: undefined });
    });
  });

  it('draws the satellite imagery once the satellite is chosen', () => {
    scheduler().run(({ cold, expectObservable }) => {
      const { satelliteImagery } = chooseBasemap({
        chosenBasemap: () => cold('p-s', { p: 'plan', s: 'satellite' }),
        loadSatelliteImagery: () => cold('i', { i: PHOTOS })
      })({ bikeRoute: of(false) });

      expectObservable(satelliteImagery).toBe('n-i', { n: undefined, i: PHOTOS });
    });
  });

  it('loads the satellite imagery only once the satellite is chosen', () => {
    scheduler().run(({ cold, expectSubscriptions }) => {
      const photos = cold('i', { i: PHOTOS });
      chooseBasemap({
        chosenBasemap: () => cold('p-s', { p: 'plan', s: 'satellite' }),
        loadSatelliteImagery: () => photos
      })({ bikeRoute: of(false) }).satelliteImagery.subscribe();

      expectSubscriptions(photos.subscriptions).toBe('--^');
    });
  });

  it('does not load the satellite imagery again when the satellite is chosen twice', () => {
    scheduler().run(({ cold, expectSubscriptions }) => {
      const photos = cold('i', { i: PHOTOS });
      chooseBasemap({
        chosenBasemap: () => cold('s-s', { s: 'satellite' }),
        loadSatelliteImagery: () => photos
      })({ bikeRoute: of(false) }).satelliteImagery.subscribe();

      expectSubscriptions(photos.subscriptions).toBe('^');
    });
  });

  it('stops drawing the imagery once the plan is chosen again', () => {
    scheduler().run(({ cold, expectObservable }) => {
      const { satelliteImagery } = chooseBasemap({
        chosenBasemap: () => cold('s-p', { s: 'satellite', p: 'plan' }),
        loadSatelliteImagery: () => cold('i', { i: PHOTOS })
      })({ bikeRoute: of(false) });

      expectObservable(satelliteImagery).toBe('i-n', { n: undefined, i: PHOTOS });
    });
  });
});

describe('what is drawn on the basemap', () => {
  const EveryChoice = { p: 'plan', t: 'transit', s: 'satellite', b: 'bike' } as const;

  it('shows the transit lines while the transit map is chosen', () => {
    scheduler().run(({ cold, expectObservable }) => {
      const { transitLinesShown } = chooseBasemap({
        chosenBasemap: () => cold('ptsb', EveryChoice),
        loadSatelliteImagery: () => cold('i', { i: PHOTOS })
      })({ bikeRoute: of(false) });

      expectObservable(transitLinesShown).toBe('hsh', { h: false, s: true });
    });
  });

  it('shows the bike lanes while the cycling map is chosen', () => {
    scheduler().run(({ cold, expectObservable }) => {
      const { bikeLanesShown } = chooseBasemap({
        chosenBasemap: () => cold('ptsbp', EveryChoice),
        loadSatelliteImagery: () => cold('i', { i: PHOTOS })
      })({ bikeRoute: of(false) });

      expectObservable(bikeLanesShown).toBe('h--sh', { h: false, s: true });
    });
  });
});

describe('the basemap during a bike route', () => {
  const Choices = { p: 'plan', t: 'transit', b: 'bike' } as const;

  const Followed = { y: true, n: false } as const;

  it.each([
    ['is the cycling map', 'p', 'n-y', 'p-b'],
    ['is the chosen one again once the route is left', 't', 'n-y-n', 't-b-t'],
    ['is the one the visitor chooses on the way', 'p---t', 'n-y', 'p-b-t'],
    ['is the plan when the visitor chooses it on the way, chosen before or not', 'p---p', 'n-y', 'p-b-p'],
    ['stays the one chosen on the way once the route is left', 'p---t', 'n-y---n', 'p-b-t'],
    ['stays the one chosen on the way while the same route goes on', 'p---t', 'n-y---y', 'p-b-t'],
    ['stays the cycling map when it was chosen before', 'b', 'n-y-n', 'b']
  ])('%s', (_, chosen, bikeRoute, expected) => {
    scheduler().run(({ hot, cold, expectObservable }) => {
      const kept = new ReplaySubject<Basemap>(1);
      hot(chosen, Choices).subscribe(kept);
      const { shown } = chooseBasemap({ chosenBasemap: () => kept, loadSatelliteImagery: () => of(PHOTOS) })({
        bikeRoute: cold(bikeRoute, Followed)
      });

      expectObservable(shown).toBe(expected, Choices);
    });
  });

  it('tells a late reader the map chosen on the way', () => {
    scheduler().run(({ cold, expectObservable }) => {
      const kept = new ReplaySubject<Basemap>(1);
      cold('p-t', Choices).subscribe(kept);
      const { shown } = chooseBasemap({ chosenBasemap: () => kept, loadSatelliteImagery: () => of(PHOTOS) })({
        bikeRoute: cold('y', Followed)
      });

      shown.subscribe();
      expectObservable(shown, '----^').toBe('----t', Choices);
    });
  });
});
