import type { Alert } from '../../domain/itinerary';
import type { FakeLine } from './fake-lines';
import type { Calls } from './fake-stops';

type Ridden = { readonly line: FakeLine; readonly calls: Calls; readonly leaves: number };

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WORKS_DAYS = 5;
const DELAYS_END_MINUTES = 150;
const OVERNIGHT_HOURS = 5;

const dayOf = (time: number): number => Math.floor(time / DAY) * DAY;

const hourOf = (time: number): number => Math.floor(time / HOUR) * HOUR;

const worksAt = (stop: string, leaves: number): Alert => ({
  effect: 'NO_SERVICE',
  cause: 'CONSTRUCTION',
  stop,
  start: new Date(dayOf(leaves)),
  end: new Date(dayOf(leaves) + WORKS_DAYS * DAY)
});

const subwayAlerts = ({ calls, leaves }: Ridden): readonly Alert[] => {
  const [works] = calls.stops;
  return [
    {
      effect: 'SIGNIFICANT_DELAYS',
      cause: 'TECHNICAL_PROBLEM',
      start: new Date(hourOf(leaves) - HOUR),
      end: new Date(hourOf(leaves) + DELAYS_END_MINUTES * MINUTE)
    },
    ...(works === undefined ? [] : [worksAt(works.name, leaves)]),
    { effect: 'ACCESSIBILITY_ISSUE', cause: 'TECHNICAL_PROBLEM', stop: calls.from }
  ];
};

const railAlerts = ({ leaves }: Ridden): readonly Alert[] => [
  {
    effect: 'NO_SERVICE',
    cause: 'MAINTENANCE',
    start: new Date(dayOf(leaves)),
    end: new Date(dayOf(leaves) + DAY + OVERNIGHT_HOURS * HOUR)
  }
];

const ALERTS: Readonly<Record<string, (ridden: Ridden) => readonly Alert[]>> = {
  'subway 22': subwayAlerts,
  'rail G': railAlerts
};

const alertsOn = (ridden: Ridden): { readonly alerts?: readonly Alert[] } => {
  const told = ALERTS[`${ridden.line.kind} ${ridden.line.name}`];
  return told === undefined ? {} : { alerts: told(ridden) };
};

export { alertsOn };
