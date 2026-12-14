import { describe, expect, it } from 'vitest';
import type { Directions } from '../../domain/find-route';
import type { Itinerary, Line } from '../../domain/itinerary';
import type { Warning } from '../../domain/traffic-alerts';
import { proposalWords } from './proposal-words.presenter';
import { proposalsOf } from './transit-proposals.presenter';

const QUAY = { longitude: 2.32, latitude: 48.84 };
const SQUARE = { longitude: 2.31, latitude: 48.83 };
const TEN = new Date('2026-12-14T09:00:00Z');
const LINE: Line = { kind: 'subway', name: '22', color: '00796B', textColor: 'FFFFFF' };

const ROUTE: Itinerary = {
  departure: TEN,
  arrival: TEN,
  distance: 1800,
  legs: [
    {
      mode: 'transit',
      path: [QUAY, SQUARE],
      ride: { line: LINE, from: 'Quai', to: 'Place', headsign: 'Plaine', departure: TEN, arrival: TEN, stops: [] }
    }
  ]
};

const warningShown = (warning?: Warning): string | undefined =>
  proposalsOf(
    {
      kind: 'routed',
      bike: 'regular',
      lineKinds: ['subway'],
      trip: { from: { kind: 'position' }, to: { kind: 'point', name: 'Place', at: SQUARE } },
      mode: 'transit',
      routes: { transit: ROUTE },
      fastest: false,
      others: [],
      proposals: [{ rank: 0, route: ROUTE, departures: [ROUTE], ...(warning === undefined ? {} : { warning }) }]
    } satisfies Directions,
    proposalWords,
    { locale: 'en-GB', timeZone: 'Europe/Paris', now: TEN }
  )[0]?.warning;

describe('the warning under a transit proposal', () => {
  it('names the line and what happens to it', () => {
    expect(warningShown({ line: LINE, level: 'disrupted' })).toBe(
      proposalWords.alerts.warnings.disrupted(proposalWords.spoken.subway('22'), '')
    );
  });

  it('is empty without an alert', () => {
    expect(warningShown()).toBe('');
  });
});
