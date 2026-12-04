import type { GeoJSONSourceSpecification, SymbolLayerSpecification } from '@maplibre/maplibre-gl-style-spec';
import type { Observable } from 'rxjs';
import { pictogramPath } from '#libraries/place-dots/place-dot';
import type { ListIcon } from '../../../../domain/place-lists';
import type { MyPlace } from '../../domain/show-my-places';
import { MY_PLACE_NAMES_LAYER, MY_PLACES_LAYER } from './my-place-layers';

type MyPlacesPalette = 'light' | 'dark';

type MyPlacesShown = {
  readonly places: Observable<readonly MyPlace[]>;
  readonly open: Observable<string | undefined>;
  readonly palette: Observable<MyPlacesPalette>;
};

type MyPlacesData = Extract<GeoJSONSourceSpecification['data'], { readonly type: 'FeatureCollection' }>;

type Look = Pick<MyPlace, 'icon' | 'colour'>;

const MY_PLACES_SOURCE = 'my-places';

const NAMES_FROM_ZOOM = 14;

const NAME_SIZE = 12.5;

const NAME_OFFSET = 1.2;

const NAME_WIDTH = 8;

const HALO_WIDTH = 1.8;

const HALOS: Readonly<Record<MyPlacesPalette, string>> = { light: '#FFFFFF', dark: 'rgba(22,24,28,0.9)' };

const DARKENED = 0.78;

const LIGHTENED = 0.45;

const WHITE = 255;

const HEX = 16;

const CHANNELS = /[\da-f]{2}/giu;

const channelsOf = (colour: string): readonly number[] =>
  Array.from(colour.matchAll(CHANNELS), ([channel]) => Number.parseInt(channel, HEX));

const hexOf = (channels: readonly number[]): string =>
  `#${channels.map((channel) => Math.round(channel).toString(HEX).padStart(2, '0')).join('')}`;

const nameColourOf = (colour: string, palette: MyPlacesPalette): string =>
  hexOf(
    channelsOf(colour).map((channel) => (palette === 'light' ? channel * DARKENED : channel + (WHITE - channel) * LIGHTENED))
  );

const myPlaceImageOf = ({ icon, colour }: Look): string => `my-place-${icon}-${colour.slice(1)}`;

const myPlaceSvg = ({ icon, colour }: { readonly icon: ListIcon; readonly colour: string }): string =>
  [
    '<svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 17 17">',
    '<rect width="17" height="17" rx="5" fill="#FFFFFF"/>',
    `<rect x="2.5" y="2.5" width="12" height="12" rx="3" fill="${colour}"/>`,
    `<path transform="translate(4.25 4.25) scale(0.354)" fill="#FFFFFF" fill-rule="evenodd" d="${pictogramPath(icon)}"/>`,
    '</svg>'
  ].join('');

const myPlacesData = (places: readonly MyPlace[], palette: MyPlacesPalette): MyPlacesData => ({
  type: 'FeatureCollection',
  features: places.map((place) => ({
    type: 'Feature',
    properties: {
      id: place.id,
      name: place.name,
      image: myPlaceImageOf(place),
      nameColour: nameColourOf(place.colour, palette)
    },
    geometry: { type: 'Point', coordinates: [place.coordinates.longitude, place.coordinates.latitude] }
  }))
});

const namesLayer = (palette: MyPlacesPalette): SymbolLayerSpecification => ({
  id: MY_PLACE_NAMES_LAYER,
  type: 'symbol',
  source: MY_PLACES_SOURCE,
  minzoom: NAMES_FROM_ZOOM,
  layout: {
    'text-field': ['get', 'name'],
    'text-font': ['Inter Bold'],
    'text-size': NAME_SIZE,
    'text-max-width': NAME_WIDTH,
    'text-variable-anchor': ['left', 'right', 'top', 'bottom'],
    'text-radial-offset': NAME_OFFSET,
    'text-justify': 'auto'
  },
  paint: { 'text-color': ['get', 'nameColour'], 'text-halo-color': HALOS[palette], 'text-halo-width': HALO_WIDTH }
});

const SQUARES: SymbolLayerSpecification = {
  id: MY_PLACES_LAYER,
  type: 'symbol',
  source: MY_PLACES_SOURCE,
  layout: {
    'icon-image': ['get', 'image'],
    'icon-allow-overlap': true,
    'icon-padding': 0
  }
};

const myPlacesLayers = (palette: MyPlacesPalette): readonly SymbolLayerSpecification[] => [namesLayer(palette), SQUARES];

export { MY_PLACES_SOURCE, type MyPlacesPalette, type MyPlacesShown, myPlaceImageOf, myPlaceSvg, myPlacesData, myPlacesLayers };
