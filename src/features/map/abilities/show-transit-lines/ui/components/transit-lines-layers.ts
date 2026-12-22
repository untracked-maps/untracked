import type {
  GeoJSONSourceSpecification,
  LineLayerSpecification,
  SymbolLayerSpecification
} from '@maplibre/maplibre-gl-style-spec';
import { type BadgePicture, badgePictures } from '../../../../ui/components/badge-pictures';
import { inkOn } from '../../domain/ink-on';
import type { TransitLine } from '../../domain/show-transit-lines';
import { OTHER_LINE_COLOUR, TRANSIT_LINES_SOURCE, transitLinesStyle } from './transit-lines-style';

type TransitLinesLayers = {
  readonly sources: Readonly<Record<string, GeoJSONSourceSpecification>>;
  readonly layers: readonly (LineLayerSpecification | SymbolLayerSpecification)[];
  readonly pictures: Readonly<Record<string, BadgePicture>>;
};

type LinesData = Extract<GeoJSONSourceSpecification['data'], { readonly type: 'FeatureCollection' }>;

const LINE_ON_SHARED_TRACKS = 'D';

const badgeOf = (number: string | undefined, colour: string): Readonly<Record<string, string>> =>
  number === undefined ? {} : { number, ink: inkOn(colour) };

const coordinatesOf = ({ number, path }: TransitLine): number[][] => {
  const coordinates = path.map(([longitude, latitude]) => [longitude, latitude]);
  return number === LINE_ON_SHARED_TRACKS ? coordinates.toReversed() : coordinates;
};

const featureOf = (line: TransitLine): LinesData['features'][number] => {
  const { mode, number, colour = OTHER_LINE_COLOUR } = line;
  return {
    type: 'Feature',
    geometry: { type: 'LineString', coordinates: coordinatesOf(line) },
    properties: { mode, colour, ...badgeOf(number, colour) }
  };
};

const transitLinesLayers = (lines: readonly TransitLine[]): TransitLinesLayers => ({
  sources: { [TRANSIT_LINES_SOURCE]: { type: 'geojson', data: { type: 'FeatureCollection', features: lines.map(featureOf) } } },
  layers: transitLinesStyle,
  pictures: badgePictures()
});

export { type TransitLinesLayers, transitLinesLayers };
