import type {
  LayerSpecification,
  Map as MapLibreMap,
  SourceSpecification,
  StyleImageInterface,
  StyleSpecification
} from 'maplibre-gl';
import { defer, EMPTY, Observable, switchMap } from 'rxjs';

type MapLayers = {
  readonly sources: Readonly<Record<string, SourceSpecification>>;
  readonly layers: readonly LayerSpecification[];
  readonly pictures?: Readonly<Record<string, Pick<StyleImageInterface, 'width' | 'height' | 'data'>>>;
};

const DRAWN_HERE = { underLabels: true };

const loadedStyle = (map: MapLibreMap): StyleSpecification | undefined => {
  const style: StyleSpecification | undefined = map.getStyle();
  return style;
};

const firstAbove = ({ layers }: StyleSpecification, keptAbove: string | undefined): string | undefined =>
  layers.find(({ id, type, metadata }) => (type === 'symbol' && metadata === undefined) || id === keptAbove)?.id;

const addPictures = (map: MapLibreMap, pictures: MapLayers['pictures']): MapLibreMap =>
  Object.entries(pictures ?? {})
    .filter(([id]) => !map.hasImage(id))
    .reduce((drawn, [id, picture]) => drawn.addImage(id, picture, { sdf: true }), map);

const addMissing = (map: MapLibreMap, { sources, layers, pictures }: MapLayers, above: string | undefined): MapLibreMap =>
  layers.reduce(
    (drawn, layer) => drawn.addLayer({ ...layer, metadata: DRAWN_HERE }, above),
    Object.entries(sources).reduce((drawn, [id, source]) => drawn.addSource(id, source), addPictures(map, pictures))
  );

const removeAll = (map: MapLibreMap, { sources, layers }: MapLayers): MapLibreMap =>
  Object.keys(sources)
    .filter((id) => map.getSource(id) !== undefined)
    .reduce(
      (cleared, id) => cleared.removeSource(id),
      layers.filter(({ id }) => map.getLayer(id) !== undefined).reduce((cleared, { id }) => cleared.removeLayer(id), map)
    );

const layersOnMap = (map: MapLibreMap, drawn: MapLayers, keptAbove: string | undefined): Observable<never> =>
  new Observable<never>(() => {
    const draw = (): void => {
      const style = loadedStyle(map);
      if (style !== undefined) {
        addMissing(map, drawn, firstAbove(style, keptAbove));
      }
    };
    draw();
    map.on('style.load', draw);
    return (): void => {
      map.off('style.load', draw);
      removeAll(map, drawn);
    };
  });

const layersOverlay =
  <Drawn>(drawn$: Observable<Drawn | undefined>, layersOf: (drawn: Drawn) => Promise<MapLayers>, keptAbove?: string) =>
  (map: MapLibreMap): Observable<never> =>
    drawn$.pipe(
      switchMap((drawn) =>
        drawn === undefined
          ? EMPTY
          : defer(() => layersOf(drawn)).pipe(switchMap((layers) => layersOnMap(map, layers, keptAbove)))
      )
    );

export { layersOverlay };
