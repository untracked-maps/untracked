import { EMPTY, map, merge, type Observable, startWith, switchMap } from 'rxjs';
import {
  DISTRICT_MARGINS,
  type MapMeasures,
  type Margins,
  offsetOf,
  type Padding,
  PLACES_MARGINS,
  paddingOf,
  ROUTE_MARGINS,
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

type Fitted = 'places' | 'route' | 'outline';

type Framed =
  | { readonly kind: 'place'; readonly at: Coordinates }
  | { readonly kind: 'exit'; readonly at: Coordinates }
  | { readonly kind: 'spot'; readonly at: Coordinates }
  | ({ readonly kind: 'view' } & FramedView)
  | { readonly kind: 'district'; readonly at: Coordinates }
  | { [Kind in Fitted]: { readonly kind: Kind; readonly at: readonly [Coordinates, ...Coordinates[]] } }[Fitted];

type FramingInputs = {
  readonly placesOpened: Observable<Coordinates>;
  readonly districtsOpened: Observable<FramedDistrict>;
  readonly placesListed: Observable<readonly [Coordinates, ...Coordinates[]]>;
  readonly routesShown?: Observable<readonly [Coordinates, ...Coordinates[]]>;
  readonly viewsOpened?: Observable<FramedView>;
  readonly exitsTouched?: Observable<Coordinates>;
  readonly spotsTouched?: Observable<Coordinates>;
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
  readonly turns?: () => Observable<unknown>;
};

const PLACE_ZOOM = 16.5;

const EXIT_ZOOM = 17;

const DISTRICT_ZOOM = 14.3;

const FLIGHT_DURATION = 800;

const DISTRICT_DURATION = 900;

const FIT_DURATION = 700;

const FIT_MOST_ZOOM = 17;

const MARGINS: Readonly<Record<Fitted, Margins>> = {
  places: PLACES_MARGINS,
  route: ROUTE_MARGINS,
  outline: DISTRICT_MARGINS
};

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

const fitOf = (at: readonly [Coordinates, ...Coordinates[]], padding: Padding, framing: Fitted): CameraMove => ({
  kind: 'fit',
  bounds: boundsOf(at),
  padding,
  maxZoom: framing === 'outline' ? DISTRICT_ZOOM : FIT_MOST_ZOOM,
  duration: framing === 'outline' ? DISTRICT_DURATION : FIT_DURATION,
  essential: false
});

const zoomOf = (framed: Framed, measures: MapMeasures): number => {
  if (framed.kind === 'view') {
    return framed.zoom;
  }
  if (framed.kind === 'district') {
    return DISTRICT_ZOOM;
  }
  if (framed.kind === 'spot') {
    return measures.zoom;
  }
  return Math.max(measures.zoom, framed.kind === 'exit' ? EXIT_ZOOM : PLACE_ZOOM);
};

const offsetFor = (framed: Framed, measures: MapMeasures): { readonly right: number; readonly down: number } => {
  if (framed.kind === 'view') {
    return { right: 0, down: 0 };
  }
  return offsetOf(framed.kind === 'place' ? underFilledSheet(measures) : measures);
};

const moveOf = (framed: Framed, measures: MapMeasures): CameraMove => {
  if (framed.kind === 'places' || framed.kind === 'route' || framed.kind === 'outline') {
    return fitOf(framed.at, paddingOf(measures, MARGINS[framed.kind]), framed.kind);
  }
  return {
    kind: 'flight',
    center: framed.at,
    zoom: zoomOf(framed, measures),
    offset: offsetFor(framed, measures),
    duration: framed.kind === 'district' ? DISTRICT_DURATION : FLIGHT_DURATION,
    essential: false
  };
};

const districtFramed = ({ at, outline: [first, ...others] }: FramedDistrict): Framed =>
  first === undefined ? { kind: 'district', at } : { kind: 'outline', at: [first, ...others] };

const framingsOf = ({ kind }: Framed, turns: Observable<unknown>): Observable<unknown> =>
  kind === 'spot' ? turns : turns.pipe(startWith(undefined));

const framedIn = ({
  placesOpened,
  districtsOpened,
  placesListed,
  routesShown = EMPTY,
  viewsOpened = EMPTY,
  exitsTouched = EMPTY,
  spotsTouched = EMPTY
}: FramingInputs): Observable<Framed> =>
  merge(
    viewsOpened.pipe(map((view): Framed => ({ kind: 'view', ...view }))),
    placesOpened.pipe(map((at): Framed => ({ kind: 'place', at }))),
    exitsTouched.pipe(map((at): Framed => ({ kind: 'exit', at }))),
    spotsTouched.pipe(map((at): Framed => ({ kind: 'spot', at }))),
    districtsOpened.pipe(map(districtFramed)),
    placesListed.pipe(map((at): Framed => ({ kind: 'places', at }))),
    routesShown.pipe(map((at): Framed => ({ kind: 'route', at })))
  );

const frameMap =
  ({ measure, turns = (): Observable<unknown> => EMPTY }: FrameMapPorts) =>
  (inputs: FramingInputs): Observable<CameraMove> =>
    framedIn(inputs).pipe(
      switchMap((framed) =>
        framingsOf(framed, turns()).pipe(
          switchMap(measure),
          map((measures) => moveOf(framed, measures))
        )
      )
    );

export { type CameraMove, type FramedView, type FramingInputs, frameMap };
