import type { Alert, Itinerary, Leg, Line, Ride } from './itinerary';

type AlertLevel = 'interrupted' | 'not-served' | 'disrupted' | 'accessibility';

type Warning = { readonly line: Line; readonly level: Exclude<AlertLevel, 'accessibility'>; readonly stop?: string };

const UNTOLD: readonly Alert['effect'][] = ['NO_EFFECT', 'ADDITIONAL_SERVICE'];

const GRAVITY: readonly AlertLevel[] = ['interrupted', 'not-served', 'disrupted', 'accessibility'];

const levelOf = ({ effect, stop }: Alert): AlertLevel => {
  if (effect === 'ACCESSIBILITY_ISSUE') {
    return 'accessibility';
  }
  if (effect === 'NO_SERVICE') {
    return stop === undefined ? 'interrupted' : 'not-served';
  }
  return 'disrupted';
};

const activeDuring =
  ({ departure, arrival }: Ride) =>
  ({ start, end }: Alert): boolean =>
    (start === undefined || start <= arrival) && (end === undefined || end >= departure);

const toldAt =
  ({ from, to }: Ride) =>
  (alert: Alert): boolean =>
    !UNTOLD.includes(alert.effect) && (levelOf(alert) !== 'accessibility' || alert.stop === from || alert.stop === to);

const gravityOf = (alert: Alert): number => GRAVITY.indexOf(levelOf(alert));

const toldOn = (ride: Ride, alerts: readonly Alert[]): Ride => ({
  ...ride,
  alerts: alerts
    .filter((alert) => activeDuring(ride)(alert) && toldAt(ride)(alert))
    .toSorted((one, other) => gravityOf(one) - gravityOf(other))
});

const toldLeg = (leg: Leg): Leg => (leg.ride?.alerts === undefined ? leg : { ...leg, ride: toldOn(leg.ride, leg.ride.alerts) });

const withAlertsTold = (route: Itinerary): Itinerary => {
  const [first, ...others] = route.legs;
  return route.legs.some(({ ride }) => ride?.alerts !== undefined)
    ? { ...route, legs: [toldLeg(first), ...others.map(toldLeg)] }
    : route;
};

const warningFrom = (line: Line, { effect, stop }: Alert): readonly Warning[] => {
  if (effect === 'ACCESSIBILITY_ISSUE') {
    return [];
  }
  if (effect !== 'NO_SERVICE') {
    return [{ line, level: 'disrupted' }];
  }
  return [stop === undefined ? { line, level: 'interrupted' } : { line, level: 'not-served', stop }];
};

const warningsOf = ({ legs }: Itinerary): readonly Warning[] =>
  legs.flatMap(({ ride }) => (ride === undefined ? [] : (ride.alerts ?? []).flatMap((alert) => warningFrom(ride.line, alert))));

const warningOf = (route: Itinerary): Warning | undefined =>
  warningsOf(route).toSorted((one, other) => GRAVITY.indexOf(one.level) - GRAVITY.indexOf(other.level))[0];

export { type AlertLevel, levelOf, type Warning, warningOf, withAlertsTold };
