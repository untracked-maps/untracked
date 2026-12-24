import { EMPTY, map, merge, type Observable, switchMap } from 'rxjs';
import {
  DISTRICT_MARGINS,
  type MapMeasures,
  offsetOf,
  type Padding,
  PLACES_MARGINS,
  paddingOf,
  underFilledSheet
} from './map-measures';
import type { Coordinates } from './show-map';

type FramedDistrict = {
  readonly at: Coordinates;
  readonly outline: readonly Coordinates[];
};

type FramedView = {
  readonly at: Coordinates;
  readonly zoom: number;
};

type Framed =
  | { readonly kind: 'place'; readonly at: Coordinates }
  | { readonly kind: 'exit'; readonly at: Coordinates }
  | ({ readonly kind: 'view' } & FramedView)
  | { readonly kind: 'district'; readonly at: Coordinates }
  | { readonly kind: 'places'; readonly at: readonly [Coordinates, ...Coordinates[]] }
  | { readonly kind: 'outline'; readonly at: readonly [Coordinates, ...Coordinates[]] };

type FramingInputs = {
  readonly placesOpened: Observable<Coordinates>;
  readonly districtsOpened: Observable<FramedDistrict>;
  readonly placesListed: Observable<readonly [Coordinates, ...Coordinates[]]>;
  readonly viewsOpened?: Observable<FramedView>;
  readonly exitsTouched?: Observable<Coordinates>;
};

type Bounds = {
  readonly west: number;
  readonly south: number;
  readonly east: number;
  readonly north: number;
};

type CameraMove =
  | {
      readonly kind: 'flight';
      readonly center: Coordinates;
      readonly zoom: number;
      readonly offset: { readonly right: number; readonly down: number };
      readonly duration: number;
      readonly essential: false;
    }
  | {
      readonly kind: 'fit';
      readonly bounds: Bounds;
      readonly padding: Padding;
      readonly maxZoom: number;
      readonly duration: number;
      readonly essential: false;
    };

type FrameMapPorts = {
  readonly measure: () => Observable<MapMeasures>;
};

const PLACE_ZOOM = 16.5;

const EXIT_ZOOM = 17;

const DISTRICT_ZOOM = 14.3;

const FLIGHT_DURATION = 800;

const DISTRICT_DURATION = 900;

const FIT_DURATION = 700;

const FIT_MOST_ZOOM = 17;

const pointBounds = ({ longitude, latitude }: Coordinates): Bounds => ({
  west: longitude,
  south: latitude,
  east: longitude,
  north: latitude
});

const widened = (bounds: Bounds, { longitude, latitude }: Coordinates): Bounds => ({
  west: Math.min(bounds.west, longitude),
  south: Math.min(bounds.south, latitude),
  east: Math.max(bounds.east, longitude),
  north: Math.max(bounds.north, latitude)
});

const boundsOf = ([first, ...others]: readonly [Coordinates, ...Coordinates[]]): Bounds =>
  others.reduce(widened, pointBounds(first));

const fitOf = (at: readonly [Coordinates, ...Coordinates[]], padding: Padding, framing: 'places' | 'outline'): CameraMove => ({
  kind: 'fit',
  bounds: boundsOf(at),
  padding,
  maxZoom: framing === 'places' ? FIT_MOST_ZOOM : DISTRICT_ZOOM,
  duration: framing === 'places' ? FIT_DURATION : DISTRICT_DURATION,
  essential: false
});

const zoomOf = (framed: Framed, measures: MapMeasures): number => {
  if (framed.kind === 'view') {
    return framed.zoom;
  }
  if (framed.kind === 'district') {
    return DISTRICT_ZOOM;
  }
  return Math.max(measures.zoom, framed.kind === 'exit' ? EXIT_ZOOM : PLACE_ZOOM);
};

const moveOf = (framed: Framed, measures: MapMeasures): CameraMove => {
  if (framed.kind === 'places' || framed.kind === 'outline') {
    return fitOf(framed.at, paddingOf(measures, framed.kind === 'places' ? PLACES_MARGINS : DISTRICT_MARGINS), framed.kind);
  }
  return {
    kind: 'flight',
    center: framed.at,
    zoom: zoomOf(framed, measures),
    offset: offsetOf(framed.kind === 'place' ? underFilledSheet(measures) : measures),
    duration: framed.kind === 'district' ? DISTRICT_DURATION : FLIGHT_DURATION,
    essential: false
  };
};

const districtFramed = ({ at, outline: [first, ...others] }: FramedDistrict): Framed =>
  first === undefined ? { kind: 'district', at } : { kind: 'outline', at: [first, ...others] };

const frameMap =
  ({ measure }: FrameMapPorts) =>
  ({
    placesOpened,
    districtsOpened,
    placesListed,
    viewsOpened = EMPTY,
    exitsTouched = EMPTY
  }: FramingInputs): Observable<CameraMove> =>
    merge(
      viewsOpened.pipe(map((view): Framed => ({ kind: 'view', ...view }))),
      placesOpened.pipe(map((at): Framed => ({ kind: 'place', at }))),
      exitsTouched.pipe(map((at): Framed => ({ kind: 'exit', at }))),
      districtsOpened.pipe(map(districtFramed)),
      placesListed.pipe(map((at): Framed => ({ kind: 'places', at })))
    ).pipe(switchMap((framed) => measure().pipe(map((measures) => moveOf(framed, measures)))));

export { type CameraMove, type FramedView, type FramingInputs, frameMap };
