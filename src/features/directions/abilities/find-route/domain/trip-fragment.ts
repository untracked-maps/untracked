import type { Coordinates, Endpoint, Field, Side, Trip, TripTime } from './trip';

const FROM_KEY: Field = 'from';
const VIA_KEY: Field = 'via';
const TO_KEY: Field = 'to';
const POSITION_WORD = 'position';
const TIME_KINDS = ['leave', 'arrive'] as const;
const MINUTE_TEXT = 16;
const DECIMALS = 5;
const MAX_LATITUDE = 90;
const MAX_LONGITUDE = 180;
const SIDES: readonly Side[] = ['north', 'south', 'east', 'west'];
const ENTRANCE_KEY = 'Entrance';
const POINT = /^(?<latitude>-?\d+(?:\.\d+)?),(?<longitude>-?\d+(?:\.\d+)?),(?<name>.{1,300})$/su;

const rounded = (value: number): number => Number(value.toFixed(DECIMALS));

const isWithin = (value: number, max: number): boolean => -max <= value && value <= max;

const isValid = ({ latitude, longitude }: Coordinates): boolean =>
  isWithin(latitude, MAX_LATITUDE) && isWithin(longitude, MAX_LONGITUDE);

const pointOf = (value: string): Endpoint | undefined => {
  const groups = POINT.exec(value)?.groups;
  if (groups === undefined) {
    return undefined;
  }
  const at = { latitude: Number(groups['latitude']), longitude: Number(groups['longitude']) };
  return isValid(at) ? { kind: 'point', name: String(groups['name']), at } : undefined;
};

const sideOf = (value: string | null): Side | undefined => SIDES.find((side) => side === value);

const entered = (end: Endpoint, side: Side | undefined): Endpoint =>
  end.kind === 'position' || side === undefined ? end : { ...end, entrance: { side, at: end.at } };

const endpointOf = (keys: URLSearchParams, field: Field): Endpoint | undefined => {
  const value = keys.get(field);
  if (value === null) {
    return undefined;
  }
  const end = value === POSITION_WORD ? { kind: 'position' as const } : pointOf(value);
  return end === undefined ? undefined : entered(end, sideOf(keys.get(`${field}${ENTRANCE_KEY}`)));
};

const minuteTextOf = (at: Date): string => `${at.toISOString().slice(0, MINUTE_TEXT)}Z`;

const timeOf = (keys: URLSearchParams): TripTime | undefined =>
  TIME_KINDS.flatMap((kind) => {
    const text = String(keys.get(kind));
    const at = new Date(text);
    return !Number.isNaN(at.getTime()) && minuteTextOf(at) === text ? [{ kind, at }] : [];
  }).at(0);

const tripOfFragment = (fragment: string): Trip | undefined => {
  const keys = new URLSearchParams(fragment);
  const from = endpointOf(keys, FROM_KEY);
  const via = endpointOf(keys, VIA_KEY);
  const to = endpointOf(keys, TO_KEY);
  const when = timeOf(keys);
  if (from === undefined || to === undefined) {
    return undefined;
  }
  return { from, ...(via === undefined ? {} : { via }), to, ...(when === undefined ? {} : { when }) };
};

const textOf = (end: Endpoint): string => {
  if (end.kind === 'position') {
    return POSITION_WORD;
  }
  const at = end.entrance?.at ?? end.at;
  return `${rounded(at.latitude)},${rounded(at.longitude)},${end.name}`;
};

const keysOf = (field: Field, end: Endpoint): string[][] => [
  [field, textOf(end)],
  ...(end.kind === 'point' && end.entrance !== undefined ? [[`${field}${ENTRANCE_KEY}`, end.entrance.side]] : [])
];

const fragmentOfTrip = (trip: Trip | undefined): string =>
  trip === undefined
    ? ''
    : new URLSearchParams([
        ...keysOf(FROM_KEY, trip.from),
        ...(trip.via === undefined ? [] : keysOf(VIA_KEY, trip.via)),
        ...keysOf(TO_KEY, trip.to),
        ...(trip.when === undefined ? [] : [[trip.when.kind, minuteTextOf(trip.when.at)]])
      ]).toString();

export { fragmentOfTrip, tripOfFragment };
