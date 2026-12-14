import { describe, expect, it } from 'vitest';
import { alertsOn } from './fake-alerts';
import type { FakeLine } from './fake-lines';

const LINE: FakeLine = {
  kind: 'subway',
  name: '22',
  color: '00796B',
  textColor: 'FFFFFF',
  every: 3,
  stopsEvery: 2,
  metresPerMinute: 450,
  headsigns: ['Plaine Haute']
};

const LEAVES = new Date('2026-12-14T10:19:00Z').getTime();

const CALLS = {
  from: 'Quai Haut',
  to: 'Place Basse',
  stops: [{ name: 'Square Fleuri', arrival: new Date('2026-12-14T10:21:00Z') }]
};

describe('the fictitious traffic alerts of the fake service', () => {
  it('slow the subway 22 until half past two hours after the hour it leaves', () => {
    expect(alertsOn({ line: LINE, calls: CALLS, leaves: LEAVES }).alerts?.[0]).toEqual({
      effect: 'SIGNIFICANT_DELAYS',
      cause: 'TECHNICAL_PROBLEM',
      start: new Date('2026-12-14T09:00:00Z'),
      end: new Date('2026-12-14T12:30:00Z')
    });
  });

  it('close the first stop the subway 22 passes, for works of five days', () => {
    expect(alertsOn({ line: LINE, calls: CALLS, leaves: LEAVES }).alerts?.[1]).toEqual({
      effect: 'NO_SERVICE',
      cause: 'CONSTRUCTION',
      stop: 'Square Fleuri',
      start: new Date('2026-12-14T00:00:00Z'),
      end: new Date('2026-12-19T00:00:00Z')
    });
  });

  it('put a lift out of order where the subway 22 is boarded', () => {
    expect(alertsOn({ line: LINE, calls: CALLS, leaves: LEAVES }).alerts?.[2]).toEqual({
      effect: 'ACCESSIBILITY_ISSUE',
      cause: 'TECHNICAL_PROBLEM',
      stop: 'Quai Haut'
    });
  });

  it('close no stop of a subway 22 that passes none', () => {
    expect(
      alertsOn({ line: LINE, calls: { ...CALLS, stops: [] }, leaves: LEAVES }).alerts?.map(({ effect }) => effect)
    ).toEqual(['SIGNIFICANT_DELAYS', 'ACCESSIBILITY_ISSUE']);
  });

  it('interrupt the RER G for the day, until five the next morning', () => {
    expect(alertsOn({ line: { ...LINE, kind: 'rail', name: 'G' }, calls: CALLS, leaves: LEAVES })).toEqual({
      alerts: [
        {
          effect: 'NO_SERVICE',
          cause: 'MAINTENANCE',
          start: new Date('2026-12-14T00:00:00Z'),
          end: new Date('2026-12-15T05:00:00Z')
        }
      ]
    });
  });

  it('give no alert on the other lines', () => {
    expect(alertsOn({ line: { ...LINE, name: '21' }, calls: CALLS, leaves: LEAVES })).toEqual({});
  });
});
