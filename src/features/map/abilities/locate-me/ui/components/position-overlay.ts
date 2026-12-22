import { type CameraOptions, type Map as MapLibreMap, Marker } from 'maplibre-gl';
import { defer, filter, finalize, merge, type Observable, tap } from 'rxjs';
import { m } from '#i18n/messages';
import type { Followed } from '../../domain/follow-visitor';
import { isFollowed, type LocateMeStatus } from '../../domain/locate-me';
import './position-overlay.css';

type FollowedView = Followed['view'];

const MOVES: Readonly<Record<Followed['move'], (map: MapLibreMap, camera: CameraOptions) => unknown>> = {
  flight: (map, camera) => map.flyTo(camera),
  jump: (map, camera) => map.jumpTo(camera),
  glide: (map, camera) => (map.isZooming() ? map : map.easeTo(camera))
};

const cameraOf = ({ center, zoom, bearing }: FollowedView): CameraOptions => ({
  center: [center.longitude, center.latitude],
  ...(zoom === undefined ? {} : { zoom }),
  ...(bearing === undefined ? {} : { bearing })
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
          tap(({ move, view }) => {
            marker.setLngLat([view.center.longitude, view.center.latitude]).addTo(map);
            MOVES[move](map, cameraOf(view));
          })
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
