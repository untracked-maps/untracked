import { Map as MapLibreMap, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { BehaviorSubject } from 'rxjs';
import { describe, expect, it, onTestFinished } from 'vitest';
import type { Directions } from '../../domain/find-route';
import type { Endpoint } from '../../domain/trip';
import { bubblesFollowing } from './route-bubbles';

const HOUSE: Endpoint = { kind: 'point', name: 'House', at: { longitude: -0.001, latitude: 0 } };
const LOUVRE: Endpoint = { kind: 'point', name: 'Museum', at: { longitude: 0, latitude: 0.001 } };
const CHAPEL: Endpoint = { kind: 'point', name: 'Chapel', at: { longitude: 0.001, latitude: 0 } };

const NOW = new Date('2026-12-07T14:00:00Z');

const FROM_HERE: Directions = {
  kind: 'routed',
  mode: 'walk',
  bike: 'regular',
  lineKinds: [],
  trip: { from: { kind: 'position' }, to: CHAPEL },
  routes: {
    walk: {
      departure: NOW,
      arrival: NOW,
      distance: 200,
      legs: [
        {
          mode: 'walk',
          path: [
            { longitude: 0, latitude: 0 },
            { longitude: 0.001, latitude: 0 }
          ]
        }
      ]
    }
  },
  fastest: false,
  others: []
};

const directionsTo = (to: Endpoint): Directions => ({ kind: 'locating', mode: 'walk', trip: { from: HOUSE, to } });

const marked = (directions: Directions, last: Directions = directions): MapLibreMap => {
  setWorkerUrl(workerUrl);
  const container = document.body.appendChild(document.createElement('div'));
  container.setAttribute('style', 'inline-size: 400px; block-size: 300px');
  const map = new MapLibreMap({ container, style: { version: 8, sources: {}, layers: [] }, center: [0, 0], zoom: 15 });
  const directions$ = new BehaviorSubject<Directions>(directions);
  const shown = bubblesFollowing(map, directions$, { onChoose: () => undefined }).subscribe();
  directions$.next(last);
  onTestFinished(() => {
    shown.unsubscribe();
    map.remove();
    container.remove();
  });
  return map;
};

const marksOf = (map: MapLibreMap, kind: string): readonly Element[] => [
  ...map.getContainer().querySelectorAll(`.route-${kind}`)
];

const tipOf = (map: MapLibreMap): readonly [number | undefined, number | undefined] => {
  const frame = map.getContainer().getBoundingClientRect();
  const pin = marksOf(map, 'arrival')[0]?.getBoundingClientRect();
  return pin === undefined
    ? [undefined, undefined]
    : [Math.round(pin.left + pin.width / 2 - frame.left), Math.round(pin.bottom - frame.top)];
};

describe('the ends of the route on the map', () => {
  it('mark the destination by a pin', () => {
    expect(marksOf(marked(directionsTo(LOUVRE)), 'arrival')).toHaveLength(1);
  });

  it('mark the start chosen by a ring', () => {
    expect(marksOf(marked(directionsTo(LOUVRE)), 'start')).toHaveLength(1);
  });

  it('move the pin to the destination changed', () => {
    const map = marked(directionsTo(LOUVRE), directionsTo(CHAPEL));
    const point = map.project([0.001, 0]);
    expect(tipOf(map)).toEqual([Math.round(point.x), Math.round(point.y)]);
  });

  it('leave the map once the directions are closed', () => {
    expect(marksOf(marked(directionsTo(LOUVRE), { kind: 'closed' }), 'arrival')).toHaveLength(0);
  });

  it('keep the same pin while the destination stays', () => {
    const directions$ = new BehaviorSubject<Directions>(directionsTo(LOUVRE));
    const map = marked(directionsTo(LOUVRE));
    const shown = bubblesFollowing(map, directions$, { onChoose: () => undefined }).subscribe();
    onTestFinished(() => shown.unsubscribe());
    const before = marksOf(map, 'arrival').at(-1);
    directions$.next(directionsTo(LOUVRE));
    expect(marksOf(map, 'arrival').at(-1)).toBe(before);
  });
});

const positionBeside = (shown: Readonly<Record<string, string>>): Element => {
  const main = document.body.appendChild(document.createElement('main'));
  const map = marked(FROM_HERE);
  const beside = document.createElement('div');
  Object.assign(beside.dataset, shown);
  main.append(map.getContainer(), beside);
  onTestFinished(() => main.remove());
  return marksOf(map, 'position')[0] ?? main;
};

describe('the start of a route from the position of the visitor', () => {
  it('is marked by a dot', () => {
    expect(positionBeside({})).toBeVisible();
  });

  it('leaves the position the map already shows alone', () => {
    expect(positionBeside({ ownPosition: '' })).not.toBeVisible();
  });

  it('gives way to the arrow of the guidance', () => {
    expect(positionBeside({ guiding: '' })).not.toBeVisible();
  });
});
