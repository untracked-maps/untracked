import { describe, expect, it } from 'vitest';
import type { Alert, Ride } from '../../domain/itinerary';
import { type AlertWords, alertLinesOf, closedStopsOf, warningText } from './transit-alerts.presenter';

const WORDS: AlertWords = {
  titles: {
    interrupted: (stop) => `No service${stop}`,
    'not-served': (stop) => `${stop} not served`,
    disrupted: (stop) => `Disrupted${stop}`,
    accessibility: () => 'Lift out of order'
  },
  causes: new Map([
    ['TECHNICAL_PROBLEM', (): string => 'Technical problem'],
    ['CONSTRUCTION', (): string => 'Works']
  ]),
  causeAt: (cause, stop) => `${cause}, at ${stop}`,
  atStop: (stop) => `At ${stop}`,
  untilDay: (date) => `until ${date}`,
  untilTime: (time) => `until ${time}`,
  more: (count) => `${count} more`,
  warnings: {
    interrupted: (line, stop) => `${line}: no service${stop}`,
    'not-served': (line, stop) => `${line}: ${stop} not served`,
    disrupted: (line, stop) => `${line}: disrupted${stop}`
  }
};

const CLOCK = { locale: 'en-GB', timeZone: 'Europe/Paris' };

const rideWith = (alerts?: readonly Alert[]): Ride => ({
  line: { kind: 'subway', name: '22', color: '00796B', textColor: 'FFFFFF' },
  from: 'Quai Haut',
  to: 'Place Basse',
  headsign: 'Plaine Haute',
  departure: new Date('2026-12-14T10:19:00Z'),
  arrival: new Date('2026-12-14T10:41:00Z'),
  stops: [],
  ...(alerts === undefined ? {} : { alerts })
});

const linesOf = (alerts: readonly Alert[]): readonly string[] =>
  alertLinesOf(rideWith(alerts), WORDS, CLOCK).map(({ level, title, detail }) => `${level} | ${title} | ${detail}`);

describe('the traffic alerts told in the detail of a ride', () => {
  it('end the same day at a time', () => {
    expect(
      linesOf([{ effect: 'SIGNIFICANT_DELAYS', cause: 'TECHNICAL_PROBLEM', end: new Date('2026-12-14T11:30:00Z') }])
    ).toEqual(['disrupted | Disrupted | Technical problem · until 12:30']);
  });

  it('end another day at a date', () => {
    expect(
      linesOf([{ effect: 'NO_SERVICE', cause: 'CONSTRUCTION', stop: 'Square Fleuri', end: new Date('2026-12-19T00:00:00Z') }])
    ).toEqual(['not-served | Square Fleuri not served | Works, at Square Fleuri · until 19 Dec']);
  });

  it('name the stop alone when the cause is not told', () => {
    expect(linesOf([{ effect: 'ACCESSIBILITY_ISSUE', cause: 'UNKNOWN_CAUSE', stop: 'Quai Haut' }])).toEqual([
      'accessibility | Lift out of order | At Quai Haut'
    ]);
  });

  it('say nothing more than their title without cause, stop or end', () => {
    expect(linesOf([{ effect: 'NO_SERVICE', cause: 'OTHER_CAUSE' }])).toEqual(['interrupted | No service | ']);
  });

  it('are none on a ride without alerts', () => {
    expect(alertLinesOf(rideWith(), WORDS, CLOCK)).toEqual([]);
  });
});

describe('the stops a ride does not serve', () => {
  it('are those the service closes, not those it only names', () => {
    expect([
      ...closedStopsOf(
        rideWith([
          { effect: 'NO_SERVICE', cause: 'CONSTRUCTION', stop: 'Square Fleuri' },
          { effect: 'NO_SERVICE', cause: 'MAINTENANCE' },
          { effect: 'ACCESSIBILITY_ISSUE', cause: 'TECHNICAL_PROBLEM', stop: 'Quai Haut' }
        ])
      )
    ]).toEqual(['Square Fleuri']);
  });

  it('are none on a ride without alerts', () => {
    expect(closedStopsOf(rideWith()).size).toBe(0);
  });
});

describe('the warning under a proposal', () => {
  it('names the stop not served', () => {
    expect(
      warningText(
        { line: { kind: 'subway', name: '22', color: '', textColor: '' }, level: 'not-served', stop: 'Square Fleuri' },
        'Metro 22',
        WORDS
      )
    ).toBe('Metro 22: Square Fleuri not served');
  });

  it('names the line of a disruption', () => {
    expect(
      warningText({ line: { kind: 'subway', name: '22', color: '', textColor: '' }, level: 'disrupted' }, 'Metro 22', WORDS)
    ).toBe('Metro 22: disrupted');
  });
});
