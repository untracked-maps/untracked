import type { PassedStop } from '../../domain/itinerary';
import type { FakeLine } from './fake-lines';
import { pickedAt } from './fake-seed';
import STOP_NAMES from './transit-stations.json' with { type: 'json' };

type Calls = {
  readonly from: string;
  readonly to: string;
  readonly stops: readonly PassedStop[];
};

const MINUTE = 60_000;

const stopsCountOf = (line: FakeLine, leaves: number, arrives: number): number =>
  Math.max(1, Math.round((arrives - leaves) / MINUTE / line.stopsEvery));

const callsAt = (first: number, count: number, leaves: number, arrives: number): Calls => ({
  from: pickedAt(STOP_NAMES, first),
  to: pickedAt(STOP_NAMES, first + count),
  stops: Array.from({ length: count - 1 }, (_, index) => ({
    name: pickedAt(STOP_NAMES, first + index + 1),
    arrival: new Date(leaves + Math.round(((arrives - leaves) * (index + 1)) / count))
  }))
});

export { type Calls, callsAt, stopsCountOf };
