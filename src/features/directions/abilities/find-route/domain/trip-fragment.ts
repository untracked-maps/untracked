import type { Coordinates, Endpoint, Trip } from './trip';

const FROM_KEY = 'from';
const TO_KEY = 'to';
const POSITION_WORD = 'position';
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

const tripOfFragment = (fragment: string): Trip | undefined => {
  const keys = new URLSearchParams(fragment);
  const from = endpointOf(keys.get(FROM_KEY));
  const to = endpointOf(keys.get(TO_KEY));
  return from === undefined || to === undefined ? undefined : { from, to };
};

const textOf = (end: Endpoint): string =>
  end.kind === 'position' ? POSITION_WORD : `${rounded(end.at.latitude)},${rounded(end.at.longitude)},${end.name}`;

const fragmentOfTrip = (trip: Trip | undefined): string =>
  trip === undefined
    ? ''
    : new URLSearchParams([
        [FROM_KEY, textOf(trip.from)],
        [TO_KEY, textOf(trip.to)]
      ]).toString();

export { fragmentOfTrip, tripOfFragment };
