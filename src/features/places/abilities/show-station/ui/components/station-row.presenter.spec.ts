import { firstValueFrom, NEVER, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { LineDepartures } from '../../domain/next-departures';
import type { Station, StationView } from '../../domain/show-station';
import { rowLinesOf, timedViewOf, untimedLineOf, untimedText } from './station-row.presenter';

const lineTo = (destination: string): LineDepartures => ({
  ref: '4',
  mode: 'subway',
  destination,
  colour: '#a0006e',
  textColour: '#ffffff',
  times: [{ told: 'at platform' }, { told: 'minutes', minutes: 4 }, { told: 'minutes', minutes: 9 }],
  live: false
});

const knownWith = (lines: readonly LineDepartures[]): StationView => ({
  status: 'open',
  id: 'station-vavin',
  exits: [],
  departures: { status: 'known', lines, served: lines }
});

const FIVE_LINES = knownWith(['A', 'B', 'C', 'D', 'E'].map(lineTo));

const stationOf = (...modes: readonly string[]): Station => ({
  id: 'station-vavin',
  lines: modes.map((mode, index) => ({ id: `line-${index}`, tags: Object.fromEntries([['route_master', mode]]) })),
  exits: []
});

describe('the lines of a station in a row of the Métro', () => {
  it('are 4 at most', () => {
    expect(rowLinesOf(FIVE_LINES).map(({ destination }) => destination)).toEqual(['A', 'B', 'C', 'D']);
  });

  it('tell 2 times each at most', () => {
    expect(rowLinesOf(FIVE_LINES)[0]?.times).toHaveLength(2);
  });

  it('are none while the departures are asked', () => {
    expect(rowLinesOf({ status: 'open', id: 'station-vavin', exits: [], departures: { status: 'asked' } })).toEqual([]);
  });

  it('are none while no station is open', () => {
    expect(rowLinesOf({ status: 'none' })).toEqual([]);
  });
});

const typeOf = (station: Station): Promise<string | undefined> =>
  firstValueFrom(untimedLineOf('station-vavin', false, () => of(station)));

describe('the type of a station in a row of the Métro', () => {
  it('is a metro station when only the metro stops there', async () => {
    expect(await typeOf(stationOf('subway', 'subway'))).toBe('Metro station · tap for times');
  });

  it('is a station when a train stops there too', async () => {
    expect(await typeOf(stationOf('subway', 'train'))).toBe('Station · tap for times');
  });

  it('is a station when no line is known', async () => {
    expect(await typeOf(stationOf())).toBe('Station · tap for times');
  });

  it('asks to touch the row for the times', () => {
    expect(untimedText('Metro station')).toBe('Metro station · tap for times');
  });
});

describe('what a row of the Métro watches', () => {
  it('is the view of a station that tells its times', async () => {
    expect(await firstValueFrom(timedViewOf('station-vavin', true, () => of(FIVE_LINES)))).toBe(FIVE_LINES);
  });

  it('is no view for a station that does not tell its times', async () => {
    expect(await firstValueFrom(timedViewOf('station-vavin', false, () => NEVER))).toEqual({ status: 'none' });
  });

  it('is the type of a station that does not tell its times', async () => {
    expect(await firstValueFrom(untimedLineOf('station-vavin', false, () => of(stationOf('subway'))))).toBe(
      'Metro station · tap for times'
    );
  });

  it('is no type for a station that tells its times', async () => {
    expect(await firstValueFrom(untimedLineOf('station-vavin', true, () => NEVER))).toBeUndefined();
  });
});
