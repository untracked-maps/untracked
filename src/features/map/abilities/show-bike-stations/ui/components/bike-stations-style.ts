import type { GeoJSONSourceSpecification, SymbolLayerSpecification } from '@maplibre/maplibre-gl-style-spec';
import { map, type Observable } from 'rxjs';
import { type BadgePicture, badgePictureId, badgePictures } from '../../../../ui/components/badge-pictures';
import { type BikeStation, takeableAt } from '../../domain/show-bike-stations';

type StationsData = Extract<GeoJSONSourceSpecification['data'], { readonly type: 'FeatureCollection' }>;

type BikeStationsLayers = {
  readonly sources: Readonly<Record<string, GeoJSONSourceSpecification>>;
  readonly layers: readonly SymbolLayerSpecification[];
  readonly pictures: Readonly<Record<string, BadgePicture>>;
  readonly updates: Readonly<Record<string, Observable<StationsData>>>;
};

const SOURCE = 'bike-stations';

const COLOURS = { bikes: '#1c7a36', none: '#8a8f98', onBikes: '#ffffff', onNone: '#1b1b1f', edge: '#ffffff' };

const STATIONS_LAYER: SymbolLayerSpecification = {
  id: SOURCE,
  type: 'symbol',
  source: SOURCE,
  layout: {
    'symbol-sort-key': ['-', ['get', 'bikes']],
    'icon-image': badgePictureId('circle'),
    'icon-padding': 0,
    'text-field': ['to-string', ['get', 'bikes']],
    'text-font': ['Inter Bold'],
    'text-size': 11,
    'text-padding': 0
  },
  paint: {
    'icon-color': ['case', ['>', ['get', 'bikes'], 0], COLOURS.bikes, COLOURS.none],
    'icon-halo-color': COLOURS.edge,
    'icon-halo-width': 1.5,
    'text-color': ['case', ['>', ['get', 'bikes'], 0], COLOURS.onBikes, COLOURS.onNone]
  }
};

const featureOf = (station: BikeStation): StationsData['features'][number] => ({
  type: 'Feature',
  geometry: { type: 'Point', coordinates: [station.at.longitude, station.at.latitude] },
  properties: { id: station.id, bikes: takeableAt(station) }
});

const dataOf = (stations: readonly BikeStation[]): StationsData => ({
  type: 'FeatureCollection',
  features: stations.map(featureOf)
});

const bikeStationsLayers = (stations: Observable<readonly BikeStation[]>): BikeStationsLayers => ({
  sources: { [SOURCE]: { type: 'geojson', data: dataOf([]) } },
  layers: [STATIONS_LAYER],
  pictures: badgePictures(),
  updates: { [SOURCE]: stations.pipe(map(dataOf)) }
});

export { type BikeStationsLayers, bikeStationsLayers };
