import { type Map as MapLibreMap, type MapMouseEvent, Marker } from 'maplibre-gl';
import { distinctUntilChanged, EMPTY, merge, Observable, switchMap } from 'rxjs';
import { getLocale } from '#i18n/runtime';
import type { Directions } from '../../domain/find-route';
import type { Coordinates } from '../../domain/trip';
import { legAt, otherRouteAt } from './other-route-at';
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

const stopSquare = (): HTMLElement => {
  const square = document.createElement('div');
  square.className = 'route-stop';
  square.setAttribute('aria-hidden', 'true');
  return square;
};

const markerOn = (
  map: MapLibreMap,
  element: HTMLElement,
  { longitude, latitude }: Coordinates,
  anchor: 'bottom' | 'center'
): Observable<never> =>
  new Observable<never>(() => {
    const marker = new Marker({ element, anchor }).setLngLat([longitude, latitude]).addTo(map);
    return (): void => {
      marker.remove();
    };
  });

const bubbleOnMap =
  (map: MapLibreMap, onChoose: (rank: number) => void) =>
  (bubble: Bubble): Observable<never> =>
    markerOn(map, elementOf(bubble, onChoose), bubble.at, 'bottom');

const stopsOf = (directions: Directions): readonly Coordinates[] => {
  const stop = routesOnMapOf(directions)?.chosen.stop;
  return stop === undefined ? [] : [stop.at];
};

type StepFraming = (step: number | undefined) => void;

const NO_FRAMING: StepFraming = () => undefined;

const linesTouched = (
  map: MapLibreMap,
  directions: Directions,
  onChoose: (rank: number) => void,
  onStep: StepFraming
): Observable<never> =>
  new Observable<never>(() => {
    const touched = ({ point }: MapMouseEvent): void => {
      const rank = otherRouteAt(map, point);
      if (rank !== undefined) {
        onChoose(rank);
      } else if (directions.kind === 'routed' && directions.detail === true) {
        onStep(legAt(map, point));
      }
    };
    map.on('click', touched);
    return (): void => {
      map.off('click', touched);
    };
  });

const bubblesOnMap = (
  map: MapLibreMap,
  directions: Directions,
  onChoose: (rank: number) => void,
  onStep: StepFraming = NO_FRAMING
): Observable<never> =>
  merge(
    linesTouched(map, directions, onChoose, onStep),
    ...bubblesOf(directions, routeWords, getLocale()).map(bubbleOnMap(map, onChoose)),
    ...stopsOf(directions).map((at) => markerOn(map, stopSquare(), at, 'center'))
  );

const bubblesFollowing = (
  map: MapLibreMap,
  directions$: Observable<Directions>,
  onChoose: (rank: number) => void,
  onStep: StepFraming
): Observable<never> =>
  directions$.pipe(
    distinctUntilChanged((before, after) => sameRoutesOnMap(routesOnMapOf(before), routesOnMapOf(after))),
    switchMap((directions) =>
      routesOnMapOf(directions) === undefined ? EMPTY : bubblesOnMap(map, directions, onChoose, onStep)
    )
  );

export { bubblesFollowing, bubblesOnMap };
