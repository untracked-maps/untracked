import { type Observable, tap } from 'rxjs';
import type { MapView } from '../../domain/show-map';
import { cameraOf } from './camera.presenter';

type JumpingMap = {
  readonly jumpTo: (
    camera: { readonly center: [number, number]; readonly zoom: number },
    eventData: { readonly originalEvent: unknown }
  ) => unknown;
};

const jumpOverlay =
  (views$: Observable<MapView>) =>
  (map: JumpingMap): Observable<MapView> =>
    views$.pipe(
      tap((view) => {
        const { center, zoom } = cameraOf(view);
        map.jumpTo({ center: [...center], zoom }, { originalEvent: view });
      })
    );

export { jumpOverlay };
