import type { Coordinates, Endpoint, Trip, TripTime } from './trip';

const FROM_KEY = 'from';
const VIA_KEY = 'via';
const TO_KEY = 'to';
const POSITION_WORD = 'position';
const TIME_KINDS = ['leave', 'arrive'] as const;
const MINUTE_TEXT = 16;
const DECIMALS = 5;
const MAX_LATITUDE = 90;
const MAX_LONGITUDE = 180;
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

const endpointOf = (value: string | null): Endpoint | undefined => {
  if (value === null) {
    return undefined;
  }
  return value === POSITION_WORD ? { kind: 'position' } : pointOf(value);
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
  const from = endpointOf(keys.get(FROM_KEY));
  const via = endpointOf(keys.get(VIA_KEY));
  const to = endpointOf(keys.get(TO_KEY));
  const when = timeOf(keys);
  if (from === undefined || to === undefined) {
    return undefined;
  }
  return { from, ...(via === undefined ? {} : { via }), to, ...(when === undefined ? {} : { when }) };
};

const textOf = (end: Endpoint): string =>
  end.kind === 'position' ? POSITION_WORD : `${rounded(end.at.latitude)},${rounded(end.at.longitude)},${end.name}`;

const fragmentOfTrip = (trip: Trip | undefined): string =>
  trip === undefined
    ? ''
    : new URLSearchParams([
        [FROM_KEY, textOf(trip.from)],
        ...(trip.via === undefined ? [] : [[VIA_KEY, textOf(trip.via)]]),
        [TO_KEY, textOf(trip.to)],
        ...(trip.when === undefined ? [] : [[trip.when.kind, minuteTextOf(trip.when.at)]])
      ]).toString();

export { fragmentOfTrip, tripOfFragment };
