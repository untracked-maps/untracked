import { type CameraOptions, type Map as MapLibreMap, Marker } from 'maplibre-gl';
import { defer, EMPTY, filter, finalize, fromEvent, merge, type Observable, scan, switchMap, take, takeUntil, tap } from 'rxjs';
import { m } from '#i18n/messages';
import type { Followed } from '../../domain/follow-visitor';
import { isFollowed, type LocateMeStatus } from '../../domain/locate-me';
import './position-overlay.css';

type FollowedView = Followed['view'];

type Shown = { readonly now: Followed; readonly before: Followed | undefined };

const TAKING_OVER = { takesOver: true } as const;

const isStraightening = (map: MapLibreMap): boolean => map.isRotating() || (map.isMoving() && map.getPitch() !== 0);

const isLeftToFinish = (map: MapLibreMap, turn: Followed['turn'], before: Followed['turn'] | undefined): boolean =>
  map.isZooming() || (turn !== 'heading' && turn === before && isStraightening(map));

const cameraOf = ({ center, zoom, bearing }: FollowedView): CameraOptions => ({
  center: [center.longitude, center.latitude],
  ...(zoom === undefined ? {} : { zoom }),
  ...(bearing === undefined ? {} : { bearing })
});

const launched = (map: MapLibreMap, { move, view }: Followed): void => {
  const camera = cameraOf(view);
  if (move === 'flight') {
    map.flyTo(camera, TAKING_OVER);
  } else if (move === 'jump') {
    map.jumpTo(camera);
  } else {
    map.easeTo(camera);
  }
};

const moved = (map: MapLibreMap, now: Followed): Observable<unknown> =>
  defer(() => {
    launched(map, now);
    return map.isMoving()
      ? fromEvent(map, 'resize').pipe(
          takeUntil(fromEvent(map, 'moveend')),
          take(1),
          switchMap(() => moved(map, now))
        )
      : EMPTY;
  });

const span = (className: string): HTMLElement => {
  const element = document.createElement('span');
  element.className = className;
  return element;
};

const positionMark = (fan: HTMLElement): HTMLElement => {
  const dot = span('locate-me-position');
  dot.setAttribute('role', 'img');
  dot.setAttribute('aria-label', m.locate_me_position());
  const mark = span('locate-me-mark');
  mark.dataset['ownPosition'] = '';
  mark.append(fan, dot);
  return mark;
};

const positionOverlay =
  (status$: Observable<LocateMeStatus>, heading$: Observable<number | undefined>) =>
  (map: MapLibreMap): Observable<unknown> =>
    defer(() => {
      const fan = span('locate-me-heading');
      fan.hidden = true;
      const marker = new Marker({ element: positionMark(fan), rotationAlignment: 'map' });
      return merge(
        status$.pipe(
          filter(isFollowed),
          scan<Followed, Shown, undefined>((shown, now) => ({ now, before: shown?.now }), undefined),
          tap(({ now }) => marker.setLngLat([now.view.center.longitude, now.view.center.latitude]).addTo(map)),
          filter(({ now, before }) => now.move !== 'glide' || !isLeftToFinish(map, now.turn, before?.turn)),
          switchMap(({ now }) => moved(map, now))
        ),
        heading$.pipe(
          tap((heading) => {
            fan.hidden = heading === undefined;
            marker.setRotation(heading ?? 0);
          })
        )
      ).pipe(finalize(() => marker.remove()));
    });

export { positionOverlay };
