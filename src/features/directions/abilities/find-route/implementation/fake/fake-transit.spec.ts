import { describe, expect, it } from 'vitest';
import type { Itinerary, PlanQuery } from '../../domain/itinerary';
import type { Coordinates } from '../../domain/trip';
import { transitBetween } from './fake-transit';

const START = { longitude: 2.35, latitude: 48.85 };
const END = { longitude: 2.38, latitude: 48.88 };
const NEAR = { longitude: 2.36, latitude: 48.86 };
const LEAVING: PlanQuery = { at: new Date('2026-12-07T14:00:00Z'), arriveBy: false };
const ARRIVING: PlanQuery = { at: new Date('2026-12-07T14:00:00Z'), arriveBy: true };

const clock = (date: Date): string => date.toISOString().slice(11, 16);

const routesOf = (query: PlanQuery = LEAVING, end: Coordinates = END): readonly Itinerary[] =>
  transitBetween(START, end, query);

const linesOf = ({ legs }: Itinerary): string =>
  legs.map(({ mode, ride }) => (ride === undefined ? mode : `${ride.line.kind} ${ride.line.name}`)).join(', ');

const ridesOf = ({ legs }: Itinerary): string =>
  legs
    .flatMap(({ ride }) => (ride === undefined ? [] : [`${clock(ride.departure)} ${ride.from} > ${ride.headsign}`]))
    .join(', ');

const timesOf = ({ departure, arrival }: Itinerary): string => `${clock(departure)} → ${clock(arrival)}`;

describe('the fake network by transit', () => {
  it('takes five combinations of lines', () => {
    expect([...new Set(routesOf().map(linesOf))]).toEqual([
      'walk, subway 22, walk',
      'walk, subway 22, walk, rail F, walk',
      'walk, bus 990, walk',
      'walk, tram 21, walk',
      'walk, rail F, walk'
    ]);
  });

  it('takes only the lines of the transit modes chosen', () => {
    expect([...new Set(routesOf({ ...LEAVING, transitModes: ['rail'] }).map(linesOf))]).toEqual(['walk, rail F, walk']);
  });

  it('takes every line when no transit mode is chosen', () => {
    expect(routesOf({ ...LEAVING, transitModes: [] })).toHaveLength(15);
  });

  it('prices a transfer from the subway to the train with one ticket', () => {
    expect(routesOf()[3]?.fare).toEqual({ amount: 2.55, currency: 'EUR' });
  });

  it('prices the bus with a bus and tram ticket', () => {
    expect(routesOf()[6]?.fare).toEqual({ amount: 2.05, currency: 'EUR' });
  });

  it('picks other lines for another trip', () => {
    expect(routesOf(LEAVING, NEAR).map(linesOf)[3]).toBe('walk, subway 23, walk, rail G, walk');
  });

  it('gives the colours of a line', () => {
    expect(routesOf()[0]?.legs[1]?.ride?.line).toEqual({
      kind: 'subway',
      name: '22',
      color: '00796B',
      textColor: 'FFFFFF'
    });
  });

  it('rides from a named stop towards a terminus', () => {
    expect(routesOf().map(ridesOf)[3]).toBe(
      '14:10 Jardin des Cerisiers > Les Marronniers, 14:16 Allée des Mélèzes > Vallée Haute'
    );
  });

  it('rides the bus, the tram and the direct train from stops of their own', () => {
    expect(
      routesOf()
        .map(ridesOf)
        .filter((_, index) => index % 3 === 0)
    ).toEqual([
      '14:10 Cité Lumière > Les Marronniers',
      '14:10 Jardin des Cerisiers > Les Marronniers, 14:16 Allée des Mélèzes > Vallée Haute',
      '14:10 Rond-Point des Hêtres > Mail Aubert',
      '14:10 Coteau des Sureaux > Parc Joliot',
      '14:16 Mail des Sorbiers > Vallée Haute'
    ]);
  });
});

describe('the fake timetable when leaving at a time', () => {
  it('leaves in time to walk to the next train of the line', () => {
    expect(routesOf().slice(0, 3).map(timesOf)).toEqual(['14:01 → 14:32', '14:04 → 14:35', '14:07 → 14:38']);
  });

  it('waits for the next train of the second line after a transfer', () => {
    expect(routesOf().slice(3, 6).map(timesOf)).toEqual(['14:01 → 14:32', '14:04 → 14:42', '14:07 → 14:42']);
  });

  it('runs a bus every eight minutes, slower than the metro', () => {
    expect(routesOf().slice(6, 9).map(timesOf)).toEqual(['14:01 → 14:39', '14:09 → 14:47', '14:17 → 14:55']);
  });

  it('runs a tram every six minutes', () => {
    expect(routesOf().slice(9, 12).map(timesOf)).toEqual(['14:01 → 14:36', '14:07 → 14:42', '14:13 → 14:48']);
  });
});

describe('the fake timetable when arriving by a time', () => {
  it('takes the latest trains that arrive in time', () => {
    expect(routesOf(ARRIVING).slice(0, 3).map(timesOf)).toEqual(['13:28 → 13:59', '13:25 → 13:56', '13:22 → 13:53']);
  });

  it('takes the latest second train that arrives in time after a transfer', () => {
    expect(routesOf(ARRIVING).slice(3, 6).map(timesOf)).toEqual(['13:19 → 13:52', '13:16 → 13:52', '13:13 → 13:52']);
  });

  it('arrives by the time asked on a line whose train arrives right then', () => {
    expect(routesOf(ARRIVING).slice(9, 12).map(timesOf)).toEqual(['13:25 → 14:00', '13:19 → 13:54', '13:13 → 13:48']);
  });
});

describe('the fake rides', () => {
  it('walks to the first stop and from the last one', () => {
    expect(routesOf()[3]?.legs.map(({ path }) => path.length)).toEqual([2, 3, 2, 3, 2]);
  });

  it('measures the length of its walks and its rides', () => {
    expect(routesOf()[0]?.distance).toBe(5531);
  });

  it('tells an exit of its own to each ride of a trip', () => {
    expect(routesOf()[3]?.legs.flatMap(({ ride }) => (ride?.exit === undefined ? [] : [ride.exit.code]))).toEqual(['6', '5']);
  });

  it('rides for a minute at least', () => {
    expect(routesOf(LEAVING, { longitude: 2.3501, latitude: 48.8501 }).slice(0, 1).map(timesOf)).toEqual(['14:00 → 14:01']);
  });
});
