import { type Map as MapLibreMap, Marker } from 'maplibre-gl';
import { defer, EMPTY, filter, finalize, merge, type Observable, tap } from 'rxjs';
import { m } from '#i18n/messages';
import type { LocateMeStatus } from '../../domain/locate-me';
import './position-overlay.css';

type Centred = Extract<LocateMeStatus, { readonly kind: 'located' }>;

type PositionView = Centred['view'];

const isCentred = (status: LocateMeStatus): status is Centred => status.kind === 'located';

const positionMark = (): HTMLElement => {
  const element = document.createElement('span');
  element.className = 'locate-me-position';
  element.setAttribute('role', 'img');
  element.setAttribute('aria-label', m.locate_me_position());
  return element;
};

const positionOverlay =
  (status$: Observable<LocateMeStatus>, opening$: Observable<PositionView> = EMPTY) =>
  (map: MapLibreMap): Observable<unknown> =>
    defer(() => {
      const marker = new Marker({ element: positionMark() });
      const marked = ({ center }: PositionView): void => {
        marker.setLngLat([center.longitude, center.latitude]).addTo(map);
      };
      return merge(
        opening$.pipe(
          tap((view) => {
            marked(view);
            map.jumpTo({ center: [view.center.longitude, view.center.latitude], zoom: view.zoom });
          })
        ),
        status$.pipe(
          filter(isCentred),
          tap(({ view }) => {
            marked(view);
            map.flyTo({ center: [view.center.longitude, view.center.latitude], zoom: view.zoom });
          })
        )
      ).pipe(finalize(() => marker.remove()));
    });

export { positionOverlay };
