import { filter, firstValueFrom, NEVER, of, startWith } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Departure } from './next-departures';
import { type Station, type StationView, showStation } from './show-station';

const NOW = Date.parse('2026-11-24T10:00:00Z');

const CHATELET: Station = {
  id: 'chatelet',
  lines: [
    {
      id: 'm4',
      tags: Object.fromEntries([
        ['route_master', 'subway'],
        ['ref', '4']
      ])
    }
  ],
  exits: []
};

const THIRTEEN: readonly Departure[] = Array.from({ length: 13 }, (_, index) => ({
  lineRef: 'm4',
  destinationName: `Destination ${index + 1}`,
  aimedDepartureTime: '2026-11-24T10:04:00Z',
  monitored: false
}));

type Known = Extract<Extract<StationView, { status: 'open' }>['departures'], { status: 'known' }>;

const isKnown = (view: StationView): view is StationView & { readonly departures: Known } =>
  view.status === 'open' && view.departures.status === 'known';

const known = async (): Promise<Known> =>
  (
    await firstValueFrom(
      showStation({ loadStation: () => of(CHATELET), loadDepartures: () => of(THIRTEEN) })({
        opened: of('chatelet'),
        time: NEVER.pipe(startWith(NOW)),
        shown: NEVER.pipe(startWith(true))
      }).pipe(filter(isKnown))
    )
  ).departures;

describe('the lines of a station with many departures', () => {
  it('are shown twelve at most', async () => {
    expect((await known()).lines).toHaveLength(12);
  });

  it('are all told as served', async () => {
    expect((await known()).served).toHaveLength(13);
  });
});
