import { type Map as MapLibreMap, type MapMouseEvent, Marker } from 'maplibre-gl';
import { distinctUntilChanged, EMPTY, merge, Observable, switchMap } from 'rxjs';
import { getLocale } from '#i18n/runtime';
import type { Directions } from '../../domain/find-route';
import { otherRouteAt } from './other-route-at';
import { type Bubble, bubblesOf } from './route-bubbles.presenter';
import { routesOnMapOf, sameRoutesOnMap } from './route-choice.presenter';
import { routeWords } from './route-words.presenter';
import './route-bubbles.css';

const kept = (event: Event): void => {
  event.stopPropagation();
};

const chosenBubble = (text: string): HTMLElement => {
  const bubble = document.createElement('div');
  bubble.className = 'route-bubble route-bubble-chosen';
  bubble.setAttribute('aria-hidden', 'true');
  bubble.textContent = text;
  return bubble;
};

const otherBubble = (text: string, label: string, choose: () => void): HTMLElement => {
  const bubble = document.createElement('button');
  bubble.type = 'button';
  bubble.className = 'route-bubble';
  bubble.setAttribute('aria-label', label);
  bubble.textContent = text;
  bubble.addEventListener('pointerdown', kept);
  bubble.addEventListener('click', (event) => {
    kept(event);
    choose();
  });
  return bubble;
};

const elementOf = ({ rank, text, label }: Bubble, onChoose: (rank: number) => void): HTMLElement =>
  rank === undefined ? chosenBubble(text) : otherBubble(text, label, () => onChoose(rank));

const bubbleOnMap =
  (map: MapLibreMap, onChoose: (rank: number) => void) =>
  (bubble: Bubble): Observable<never> =>
    new Observable<never>(() => {
      const marker = new Marker({ element: elementOf(bubble, onChoose), anchor: 'bottom' })
        .setLngLat([bubble.at.longitude, bubble.at.latitude])
        .addTo(map);
      return (): void => {
        marker.remove();
      };
    });

const linesTouched = (map: MapLibreMap, onChoose: (rank: number) => void): Observable<never> =>
  new Observable<never>(() => {
    const touched = ({ point }: MapMouseEvent): void => {
      const rank = otherRouteAt(map, point);
      if (rank !== undefined) {
        onChoose(rank);
      }
    };
    map.on('click', touched);
    return (): void => {
      map.off('click', touched);
    };
  });

const bubblesOnMap = (map: MapLibreMap, directions: Directions, onChoose: (rank: number) => void): Observable<never> =>
  merge(linesTouched(map, onChoose), ...bubblesOf(directions, routeWords, getLocale()).map(bubbleOnMap(map, onChoose)));

const bubblesFollowing = (
  map: MapLibreMap,
  directions$: Observable<Directions>,
  onChoose: (rank: number) => void
): Observable<never> =>
  directions$.pipe(
    distinctUntilChanged((before, after) => sameRoutesOnMap(routesOnMapOf(before), routesOnMapOf(after))),
    switchMap((directions) => (routesOnMapOf(directions) === undefined ? EMPTY : bubblesOnMap(map, directions, onChoose)))
  );

export { bubblesFollowing, bubblesOnMap };
