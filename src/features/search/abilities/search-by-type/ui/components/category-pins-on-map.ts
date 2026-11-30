import type { GeoJSONSource, Map as MapLibreMap, StyleSpecification } from 'maplibre-gl';
import {
  combineLatest,
  distinctUntilChanged,
  EMPTY,
  from,
  fromEvent,
  ignoreElements,
  map as mapEach,
  Observable,
  of,
  startWith,
  switchMap,
  tap
} from 'rxjs';
import { placeDotSvg } from '#libraries/place-dots/place-dot';
import type { CategoryKey } from '../../../../domain/categories';
import DRAWINGS from '../../../../ui/components/category-drawings.json' with { type: 'json' };
import type { Pinned } from '../../domain/category-on-map';
import { CATEGORY_PINS_SOURCE, categoryPinsData, categoryPinsLayers, type PinPalette, pinIconOf } from './category-pins-style';

const PIXEL_RATIO = 2;

const IMAGE_SIZE = 24 * PIXEL_RATIO;

const hasStyle = (map: MapLibreMap): boolean => {
  const style: StyleSpecification | undefined = map.getStyle();
  return style !== undefined;
};

const pictureOf = (category: CategoryKey): Observable<HTMLImageElement> => {
  const picture = new Image(IMAGE_SIZE, IMAGE_SIZE);
  picture.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(placeDotSvg(DRAWINGS[category]))}`;
  return from(picture.decode()).pipe(mapEach(() => picture));
};

const pinImageOn = (map: MapLibreMap, category: CategoryKey): Observable<MapLibreMap> =>
  map.hasImage(pinIconOf(category))
    ? of(map)
    : pictureOf(category).pipe(
        mapEach((picture) => {
          if (!map.hasImage(pinIconOf(category))) {
            map.addImage(pinIconOf(category), picture, { pixelRatio: PIXEL_RATIO });
          }
          return map;
        })
      );

const layersOn = (map: MapLibreMap, category: CategoryKey, palette: PinPalette): Observable<MapLibreMap> =>
  new Observable<MapLibreMap>((subscriber) => {
    const layers = categoryPinsLayers(category, palette);
    if (hasStyle(map)) {
      map.addSource(CATEGORY_PINS_SOURCE, { type: 'geojson', data: categoryPinsData([]) });
      layers.map((layer) => map.addLayer(layer));
      subscriber.next(map);
    }
    return (): void => {
      layers.filter(({ id }) => map.getLayer(id) !== undefined).map(({ id }) => map.removeLayer(id));
      if (map.getSource(CATEGORY_PINS_SOURCE) !== undefined) {
        map.removeSource(CATEGORY_PINS_SOURCE);
      }
    };
  });

const drawnFor = (map: MapLibreMap, category: CategoryKey | undefined, palette: PinPalette): Observable<MapLibreMap> =>
  category === undefined ? EMPTY : pinImageOn(map, category).pipe(switchMap((ready) => layersOn(ready, category, palette)));

const drawCategoryPins = (
  map: MapLibreMap,
  pinned$: Observable<Pinned | undefined>,
  palette$: Observable<PinPalette>
): Observable<never> =>
  combineLatest([
    combineLatest([
      fromEvent(map, 'style.load').pipe(startWith(undefined)),
      palette$,
      pinned$.pipe(
        mapEach((pinned) => pinned?.category),
        distinctUntilChanged()
      )
    ]).pipe(switchMap(([, palette, category]) => drawnFor(map, category, palette))),
    pinned$
  ]).pipe(
    tap(([drawn, pinned]) =>
      drawn.getSource<GeoJSONSource>(CATEGORY_PINS_SOURCE)?.setData(categoryPinsData(pinned?.places ?? []))
    ),
    ignoreElements()
  );

export { drawCategoryPins };
