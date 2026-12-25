import { type Map as MapLibreMap, Marker } from 'maplibre-gl';
import {
  animationFrames,
  defer,
  filter,
  finalize,
  last,
  map,
  merge,
  Observable,
  type OperatorFunction,
  of,
  scan,
  shareReplay,
  startWith,
  switchMap,
  take,
  takeUntil,
  takeWhile,
  tap,
  withLatestFrom
} from 'rxjs';
import { m } from '#i18n/messages';
import { mapCoversOf } from '#libraries/design/map-covers';
import type { Follow } from './guidance.presenter';
import { cameraOf, type Glide, glideMillisOf, placedAt } from './guidance-camera.presenter';
import './guidance-overlay.css';

type GuidanceInputs = {
  readonly follows: Observable<Follow>;
  readonly recentres: Observable<unknown>;
  readonly onDrift: (drifted: boolean) => void;
};

type Padding = { readonly top: number; readonly bottom: number; readonly left: number; readonly right: number };

type Move = { readonly follow: Follow; readonly duration: number };

const SVG = 'http://www.w3.org/2000/svg';

const ARROW = '<path d="M22 8 12 33 22 27Z" fill="#FFFFFF"/><path d="M22 8 32 33 22 27Z" fill="#D5DAE2"/>';

const RECENTRE_MILLIS = 500;

const SHARE_BELOW_THE_MIDDLE = 0.1;

const COVERS = '[data-sheet-top], [data-sheet-open], [data-sheet-above]';

const FRAMES_UNTIL_SHEETS_KNOW_THEIR_HEIGHT = 2;

const arrowMark = (): HTMLElement => {
  const disc = document.createElement('span');
  disc.className = 'guidance-arrow';
  disc.setAttribute('role', 'img');
  disc.setAttribute('aria-label', m.guidance_position());
  const image = document.createElementNS(SVG, 'svg');
  image.setAttribute('viewBox', '10 6 24 29');
  image.setAttribute('aria-hidden', 'true');
  image.innerHTML = ARROW;
  disc.append(image);
  return disc;
};

const stillWanted = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

const glideMillis = (glide: Glide): number => (stillWanted() ? 0 : glideMillisOf(glide));

const paddingOf = (): Padding => {
  const { topBarBottom, aboveSheet, sheet } = mapCoversOf(document);
  return {
    top: topBarBottom,
    bottom: sheet.layout === 'bottom' && Number.isFinite(sheet.height) ? sheet.height + aboveSheet : 0,
    left: sheet.layout === 'side' ? sheet.end : 0,
    right: 0
  };
};

const followed =
  (mapLibre: MapLibreMap) =>
  ({ follow, duration }: Move): void => {
    const padding = paddingOf();
    const visible = mapLibre.getContainer().clientHeight - padding.top - padding.bottom;
    mapLibre.easeTo({
      ...cameraOf(follow, duration),
      padding,
      offset: [0, visible * SHARE_BELOW_THE_MIDDLE],
      easing: (share) => share
    });
  };

const shares = (duration: number): Observable<number> =>
  duration === 0
    ? of(1)
    : animationFrames().pipe(
        map(({ elapsed }) => Math.min(1, elapsed / duration)),
        takeWhile((share) => share < 1, true)
      );

const GESTURES = ['wheel', 'movestart', 'dragstart', 'zoomstart', 'rotatestart', 'pitchstart'] as const;

type Gesture = (typeof GESTURES)[number];

const gesturesOf =
  (mapLibre: MapLibreMap) =>
  (gesture: Gesture): Observable<unknown> =>
    new Observable<unknown>((subscriber) => {
      const touched = ({ originalEvent }: { readonly originalEvent?: unknown }): void => {
        if (originalEvent !== undefined) {
          subscriber.next(originalEvent);
        }
      };
      mapLibre.on(gesture, touched);
      return (): void => {
        mapLibre.off(gesture, touched);
      };
    });

const touches = (mapLibre: MapLibreMap): Observable<unknown> => merge(...GESTURES.map(gesturesOf(mapLibre)));

const coversResized = (): Observable<unknown> =>
  new Observable<unknown>((subscriber) => {
    const observer = new ResizeObserver((entries) => subscriber.next(entries));
    [...document.querySelectorAll(COVERS)].map((cover) => observer.observe(cover));
    return observer.disconnect.bind(observer);
  }).pipe(filter((_, index) => index > 0));

const reframedMillis = (left: number): number => (stillWanted() ? 0 : Math.max(RECENTRE_MILLIS, left));

const keptFramed = (touched: Observable<unknown>): OperatorFunction<Move, Move> =>
  switchMap(({ follow, duration }) => {
    const end = performance.now() + duration;
    return coversResized().pipe(
      takeUntil(touched),
      map(() => ({ follow, duration: reframedMillis(end - performance.now()) })),
      startWith({ follow, duration })
    );
  });

const glided: OperatorFunction<Follow, Glide> = scan<Follow, Glide, undefined>(
  (previous, to) => ({ from: previous?.to, to }),
  undefined
);

const movesOf = (glides: Observable<Glide>, recentres: Observable<unknown>): Observable<Move> =>
  merge(
    glides.pipe(map((glide) => ({ follow: glide.to, duration: glideMillis(glide) }))),
    recentres.pipe(
      withLatestFrom(glides),
      map(([, { to }]) => ({ follow: to, duration: reframedMillis(0) }))
    )
  );

const arrowMoved = (marker: Marker, mapLibre: MapLibreMap): OperatorFunction<Glide, unknown> =>
  switchMap((glide: Glide) =>
    shares(glideMillis(glide)).pipe(
      map((share) => placedAt(glide, share)),
      tap(({ at, rotation }) => marker.setLngLat([at.longitude, at.latitude]).setRotation(rotation).addTo(mapLibre))
    )
  );

const flattened = (marker: Marker, mapLibre: MapLibreMap, onDrift: GuidanceInputs['onDrift']) => (): void => {
  marker.remove();
  mapLibre.jumpTo({ pitch: 0, bearing: 0, padding: { top: 0, bottom: 0, left: 0, right: 0 } });
  onDrift(false);
};

const guidanceOverlay =
  ({ follows, recentres, onDrift }: GuidanceInputs) =>
  (mapLibre: MapLibreMap): Observable<unknown> =>
    defer(() => {
      const marker = new Marker({ element: arrowMark(), rotationAlignment: 'map', pitchAlignment: 'map' });
      const glides = follows.pipe(glided, shareReplay({ bufferSize: 1, refCount: true }));
      return merge(
        movesOf(glides, recentres).pipe(
          keptFramed(touches(mapLibre)),
          switchMap((move) =>
            animationFrames().pipe(
              take(FRAMES_UNTIL_SHEETS_KNOW_THEIR_HEIGHT),
              last(),
              map(() => move)
            )
          ),
          tap(followed(mapLibre)),
          tap(() => onDrift(false))
        ),
        glides.pipe(arrowMoved(marker, mapLibre)),
        touches(mapLibre).pipe(tap(() => onDrift(true)))
      ).pipe(finalize(flattened(marker, mapLibre, onDrift)));
    });

export { guidanceOverlay };
