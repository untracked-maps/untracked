import type { GeoJSONSource, Map as MapLibreMap, StyleSpecification } from 'maplibre-gl';
import {
  combineLatest,
  forkJoin,
  from,
  fromEvent,
  ignoreElements,
  map as mapEach,
  Observable,
  startWith,
  switchMap,
  tap
} from 'rxjs';
import { LIST_COLOURS, type ListIcon } from '../../../../domain/place-lists';
import type { MyPlacesPalette } from '../../domain/name-colours';
import type { MyPlace } from '../../domain/show-my-places';
import { MY_PLACE_NAMES_LAYER, MY_PLACES_LAYER } from './my-place-layers';
import {
  MY_PLACES_SOURCE,
  type MyPlacesShown,
  myPlaceImageOf,
  myPlaceSvg,
  myPlacesData,
  myPlacesLayers
} from './my-places-style';

const PIXEL_RATIO = 2;

const SQUARE_SIZE = 17;

const IMAGE_SIZE = SQUARE_SIZE * PIXEL_RATIO;

const ICONS: readonly ListIcon[] = ['heart', 'star'];

const LOOKS = ICONS.flatMap((icon) => LIST_COLOURS.map((colour) => ({ icon, colour })));

const hasStyle = (map: MapLibreMap): boolean => {
  const style: StyleSpecification | undefined = map.getStyle();
  return style !== undefined;
};

const pictureOf = (look: Pick<MyPlace, 'icon' | 'colour'>): Observable<HTMLImageElement> => {
  const picture = new Image(IMAGE_SIZE, IMAGE_SIZE);
  picture.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(myPlaceSvg(look))}`;
  return from(picture.decode()).pipe(mapEach(() => picture));
};

const imagesOn = (map: MapLibreMap): Observable<MapLibreMap> =>
  forkJoin(LOOKS.map((look) => pictureOf(look).pipe(mapEach((picture) => ({ look, picture }))))).pipe(
    mapEach((pictures) =>
      pictures
        .filter(({ look }) => !map.hasImage(myPlaceImageOf(look)))
        .reduce((drawn, { look, picture }) => {
          drawn.addImage(myPlaceImageOf(look), picture, { pixelRatio: PIXEL_RATIO });
          return drawn;
        }, map)
    )
  );

const LAYERS: readonly string[] = [MY_PLACE_NAMES_LAYER, MY_PLACES_LAYER];

const cleared = (map: MapLibreMap): MapLibreMap => {
  const bare = LAYERS.filter((id) => map.getLayer(id) !== undefined).reduce((drawn, id) => drawn.removeLayer(id), map);
  return bare.getSource(MY_PLACES_SOURCE) === undefined ? bare : bare.removeSource(MY_PLACES_SOURCE);
};

const layersOn = (map: MapLibreMap, palette: MyPlacesPalette): Observable<MapLibreMap> =>
  new Observable<MapLibreMap>((subscriber) => {
    if (hasStyle(map)) {
      const source = map.addSource(MY_PLACES_SOURCE, { type: 'geojson', data: myPlacesData([], palette) });
      subscriber.next(myPlacesLayers(palette).reduce((drawn, layer) => drawn.addLayer(layer), source));
    }
    return (): void => {
      cleared(map);
    };
  });

const drawMyPlaces = (map: MapLibreMap, { places, open, palette }: MyPlacesShown): Observable<never> =>
  combineLatest([fromEvent(map, 'style.load').pipe(startWith(undefined)), palette]).pipe(
    switchMap(([, shownIn]) =>
      imagesOn(map).pipe(
        switchMap((ready) => layersOn(ready, shownIn)),
        switchMap((drawn) =>
          combineLatest([places, open]).pipe(mapEach(([shown, opened]) => ({ drawn, shown, opened, shownIn })))
        )
      )
    ),
    tap(({ drawn, shown, opened, shownIn }) =>
      drawn.getSource<GeoJSONSource>(MY_PLACES_SOURCE)?.setData(
        myPlacesData(
          shown.filter(({ id }) => id !== opened),
          shownIn
        )
      )
    ),
    ignoreElements()
  );

export { drawMyPlaces };
