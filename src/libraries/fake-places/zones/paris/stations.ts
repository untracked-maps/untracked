import type { FakeLine, FakeStation } from '../../fake-station';
import DIRECTIONS_FILE from './line-directions/fr.json' with { type: 'json' };
import LINES_FILE from './lines.json' with { type: 'json' };
import STATIONS_FILE from './stations.json' with { type: 'json' };
import { transitLines } from './transit-stations';

type StationEntry = {
  readonly tags: FakeStation['tags'];
  readonly lines: readonly string[];
  readonly exits: FakeStation['exits'];
  readonly skippedDirections: readonly string[];
};

const ENTRIES: Readonly<Record<string, StationEntry>> = STATIONS_FILE;

const DIRECTIONS: readonly (readonly [string, readonly string[]])[] = Object.entries(DIRECTIONS_FILE);

const LINES: readonly Omit<FakeLine, 'directions'>[] = LINES_FILE;

const servedBy = (id: string): readonly FakeLine[] =>
  LINES.filter((line) => line.id === id).flatMap(({ tags }) =>
    DIRECTIONS.filter(([lineId]) => lineId === id).map(([, directions]) => ({ id, tags, directions }))
  );

const skipping =
  (skipped: readonly string[]) =>
  (line: FakeLine): FakeLine => ({
    ...line,
    directions: line.directions.filter((direction) => !skipped.includes(direction))
  });

const stationOf = ([id, { tags, lines, exits, skippedDirections }]: readonly [string, StationEntry]): FakeStation => ({
  id,
  tags,
  lines: lines.flatMap(servedBy).map(skipping(skippedDirections)),
  exits
});

const transitStationOf = ([id, lines, reference]: readonly [string, readonly string[], string]): FakeStation => ({
  id,
  tags: { 'ref:FR:STIF': reference },
  lines: lines.flatMap(servedBy),
  exits: []
});

const stations = (): readonly FakeStation[] => [
  ...Object.entries(ENTRIES).map(stationOf),
  ...transitLines().map(transitStationOf)
];

export { stations };
