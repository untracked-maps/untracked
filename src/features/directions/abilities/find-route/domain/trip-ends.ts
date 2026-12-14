import { reachedAt, tripEntered } from './entrances';
import type { Coordinates, Endpoint, Field, Trip } from './trip';

type Located = { readonly kind: 'located'; readonly position: Coordinates };

type NotLocated = { readonly kind: 'permission-denied' | 'position-unavailable' | 'timeout' };

type Position = Coordinates | 'locating' | 'lost';

type Ends = { readonly from: Coordinates; readonly via: Coordinates | undefined; readonly to: Coordinates };

type TripEnds = { readonly trip: Trip; readonly ends: Ends | Field | 'locating' };

const positionOf = (answer: Located | NotLocated): Position => (answer.kind === 'located' ? answer.position : 'lost');

const coordinatesOf = (end: Endpoint, position: Position): Coordinates | Position =>
  end.kind === 'point' ? reachedAt(end) : position;

const isCoordinates = (value: Coordinates | Position): value is Coordinates => typeof value !== 'string';

const FIELDS: readonly Field[] = ['from', 'via', 'to'];

const endsOf = (asked: Trip, position: Position): TripEnds => {
  const trip = tripEntered(asked, isCoordinates(position) ? position : undefined);
  const from = coordinatesOf(trip.from, position);
  const via = trip.via === undefined ? undefined : coordinatesOf(trip.via, position);
  const to = coordinatesOf(trip.to, position);
  const lost = FIELDS.find((field) => ({ from, via, to })[field] === 'lost');
  if (lost !== undefined) {
    return { trip, ends: lost };
  }
  return isCoordinates(from) && isCoordinates(to) && (via === undefined || isCoordinates(via))
    ? { trip, ends: { from, via, to } }
    : { trip, ends: 'locating' };
};

const needsPosition = ({ from, via, to }: Trip): boolean => [from, via, to].some((end) => end?.kind === 'position');

export { type Ends, endsOf, type Located, type NotLocated, needsPosition, type Position, positionOf, type TripEnds };
