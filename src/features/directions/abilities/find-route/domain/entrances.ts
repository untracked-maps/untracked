import type { Coordinates, Endpoint, Side, Trip } from './trip';

const DEGREES_PER_HALF_TURN = 180;

const eastwardOf = (from: Coordinates, to: Coordinates): number =>
  (to.longitude - from.longitude) * Math.cos((from.latitude * Math.PI) / DEGREES_PER_HALF_TURN);

const northwardOf = (from: Coordinates, to: Coordinates): number => to.latitude - from.latitude;

const squaredDistance = (from: Coordinates, to: Coordinates): number => eastwardOf(from, to) ** 2 + northwardOf(from, to) ** 2;

const sideOf = (center: Coordinates, at: Coordinates): Side => {
  const east = eastwardOf(center, at);
  const north = northwardOf(center, at);
  if (Math.abs(north) >= Math.abs(east)) {
    return north > 0 ? 'north' : 'south';
  }
  return east > 0 ? 'east' : 'west';
};

const nearestTo =
  (target: Coordinates) =>
  (nearest: Coordinates, other: Coordinates): Coordinates =>
    squaredDistance(other, target) < squaredDistance(nearest, target) ? other : nearest;

const enteredFrom = (end: Endpoint, from: Coordinates | undefined): Endpoint => {
  if (end.kind === 'position' || from === undefined) {
    return end;
  }
  const [first, ...others] = end.entrances ?? [];
  if (first === undefined) {
    return end;
  }
  const at = others.reduce(nearestTo(from), first);
  return { ...end, entrance: { side: sideOf(end.at, at), at } };
};

const centreOf = (end: Endpoint, position: Coordinates | undefined): Coordinates | undefined =>
  end.kind === 'point' ? end.at : position;

const tripEntered = (trip: Trip, position: Coordinates | undefined): Trip => {
  const { from, via, to } = trip;
  const before = centreOf(via ?? from, position);
  return {
    ...trip,
    from: enteredFrom(from, centreOf(via ?? to, position)),
    ...(via === undefined ? {} : { via: enteredFrom(via, centreOf(from, position)) }),
    to: enteredFrom(to, before)
  };
};

const reachedAt = (end: Endpoint & { readonly kind: 'point' }): Coordinates => end.entrance?.at ?? end.at;

export { reachedAt, tripEntered };
