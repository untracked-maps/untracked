import type { Coordinates } from '../../domain/trip';
import type { Follow } from './guidance.presenter';

type Glide = { readonly from: Follow | undefined; readonly to: Follow };

type Placed = { readonly at: Coordinates; readonly rotation: number };

type Camera = {
  readonly center: { readonly lng: number; readonly lat: number };
  readonly bearing: number;
  readonly pitch: number;
  readonly zoom: number;
  readonly duration: number;
};

const PITCH = 50;
const SHORTEST_GLIDE = 300;
const LONGEST_GLIDE = 2000;
const MILLISECONDS_PER_METRE = 2;
const METRES_PER_DEGREE = 111_320;
const FULL_TURN = 360;
const HALF_TURN = 180;

const turnedTowards = (from: number, to: number): number =>
  from + ((((to - from) % FULL_TURN) + FULL_TURN + HALF_TURN) % FULL_TURN) - HALF_TURN;

const metresBetween = (one: Coordinates, other: Coordinates): number =>
  Math.hypot(
    (other.longitude - one.longitude) * Math.cos((one.latitude * Math.PI) / HALF_TURN),
    other.latitude - one.latitude
  ) * METRES_PER_DEGREE;

const glideMillisOf = ({ from, to }: Glide): number =>
  from === undefined
    ? 0
    : Math.min(LONGEST_GLIDE, Math.max(SHORTEST_GLIDE, metresBetween(from.at, to.at) * MILLISECONDS_PER_METRE));

const along = (from: number, to: number, share: number): number => from + (to - from) * share;

const placedAt = ({ from, to }: Glide, share: number): Placed =>
  from === undefined
    ? { at: to.at, rotation: to.heading }
    : {
        at: {
          longitude: along(from.at.longitude, to.at.longitude, share),
          latitude: along(from.at.latitude, to.at.latitude, share)
        },
        rotation: along(from.heading, turnedTowards(from.heading, to.heading), share)
      };

const cameraOf = ({ at, heading, zoom }: Follow, duration: number): Camera => ({
  center: { lng: at.longitude, lat: at.latitude },
  bearing: heading,
  pitch: PITCH,
  zoom,
  duration
});

export { cameraOf, type Glide, glideMillisOf, placedAt };
