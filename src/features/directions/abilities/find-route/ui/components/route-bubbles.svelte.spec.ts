import { Map as MapLibreMap, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { describe, expect, it, onTestFinished } from 'vitest';
import type { Directions } from '../../domain/find-route';
import type { Itinerary } from '../../domain/itinerary';
import { bubblesOnMap } from './route-bubbles';

const DEPARTURE = new Date(2026, 11, 7, 14, 0);

const routeOf = (minutes: number, east: number): Itinerary => ({
  departure: DEPARTURE,
  arrival: new Date(DEPARTURE.getTime() + minutes * 60_000),
  distance: 1500,
  legs: [
    {
      mode: 'walk',
      path: [
        { longitude: 0, latitude: 0 },
        { longitude: east, latitude: 0.002 },
        { longitude: 0, latitude: 0.004 }
      ]
    }
  ]
});

const DIRECTIONS: Directions = {
  kind: 'routed',
  bike: 'regular',
  lineKinds: ['subway', 'rail', 'tram', 'bus'],
  mode: 'walk',
  trip: { from: { kind: 'position' }, to: { kind: 'point', name: 'Lune', at: { longitude: 0, latitude: 0.004 } } },
  routes: { walk: routeOf(18, 0.001) },
  fastest: true,
  others: [{ rank: 1, route: routeOf(21, -0.001), compared: { kind: 'slower', minutes: 3 } }]
};

const shownMap = async (): Promise<MapLibreMap> => {
  setWorkerUrl(workerUrl);
  const container = document.body.appendChild(document.createElement('div'));
  container.setAttribute('style', 'inline-size: 400px; block-size: 300px');
  const map = new MapLibreMap({ container, style: { version: 8, sources: {}, layers: [] }, center: [0, 0.002], zoom: 15 });
  onTestFinished(() => {
    map.remove();
    container.remove();
  });
  await map.once('style.load');
  return map;
};

const bubbleButtons = (map: MapLibreMap): readonly HTMLButtonElement[] => [
  ...map.getContainer().querySelectorAll<HTMLButtonElement>('button.route-bubble')
];

describe('the bubbles of the routes on the map', () => {
  it('choose the other route touched', async () => {
    const map = await shownMap();
    const chosen: number[] = [];
    const shown = bubblesOnMap(map, DIRECTIONS, {
      onChoose: (rank) => {
        chosen.push(rank);
      }
    }).subscribe();
    onTestFinished(() => shown.unsubscribe());
    bubbleButtons(map)[0]?.click();
    expect(chosen).toEqual([1]);
  });

  it('are all as tall', async () => {
    const map = await shownMap();
    const shown = bubblesOnMap(map, DIRECTIONS, { onChoose: () => undefined }).subscribe();
    onTestFinished(() => shown.unsubscribe());
    expect(
      [...map.getContainer().querySelectorAll<HTMLElement>('.route-bubble')].map(({ offsetHeight }) => offsetHeight)
    ).toEqual([28, 28]);
  });

  it('leave the map once the routes are gone', async () => {
    const map = await shownMap();
    bubblesOnMap(map, DIRECTIONS, { onChoose: () => undefined })
      .subscribe()
      .unsubscribe();
    expect(map.getContainer().querySelectorAll('.route-bubble')).toHaveLength(0);
  });
});

describe('the stop of the route on the map', () => {
  it('is marked by a square', async () => {
    const map = await shownMap();
    const walk = { ...routeOf(18, 0.001), stop: { at: { longitude: 0.001, latitude: 0.002 }, after: 1, resumes: DEPARTURE } };
    const shown = bubblesOnMap(map, { ...DIRECTIONS, routes: { walk }, others: [] }, { onChoose: () => undefined }).subscribe();
    onTestFinished(() => shown.unsubscribe());
    expect(map.getContainer().querySelectorAll('.route-stop')).toHaveLength(1);
  });
});
