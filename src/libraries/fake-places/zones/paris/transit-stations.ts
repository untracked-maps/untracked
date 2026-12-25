import type { FakePlace } from '../../fake-place';
import TRANSIT_STATIONS_FILE from './transit-stations.json' with { type: 'json' };

type TransitStation = (typeof TRANSIT_STATIONS_FILE)[number];

const CITY = 'Paris';

const COUNTRY = 'FR';

const UNKNOWN_FAME = 0;

const isMetro = (line: string): boolean => line.startsWith('metro-');

const placeOf = ({ id, name, postalCode, coordinates, lines, 'ref:FR:STIF': reference }: TransitStation): FakePlace => ({
  id,
  name,
  kind: 'station',
  ...(lines.every(isMetro) ? { station: 'subway' } : {}),
  address: { postalCode, addressLocality: CITY, addressCountry: COUNTRY },
  tags: { 'ref:FR:STIF': reference },
  coordinates,
  fame: UNKNOWN_FAME
});

const transitStations = (): readonly FakePlace[] => TRANSIT_STATIONS_FILE.map(placeOf);

const transitLines = (): readonly (readonly [id: string, lines: readonly string[], reference: string])[] =>
  TRANSIT_STATIONS_FILE.map(({ id, lines, 'ref:FR:STIF': reference }) => [id, lines, reference]);

export { transitLines, transitStations };
