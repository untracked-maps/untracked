import assert from 'node:assert/strict';
import { type DataTable, Given, Then } from '@cucumber/cucumber';
import type { Alert, LineKind } from './domain/itinerary';
import { levelOf } from './domain/traffic-alerts';
import { type FindRouteWorld, routed } from './find-route.steps';
import { DEPARTURE, type LineAlert, MINUTE, type ServiceWorld } from './find-route-service.steps';

const EFFECTS: readonly Alert['effect'][] = [
  'NO_SERVICE',
  'REDUCED_SERVICE',
  'SIGNIFICANT_DELAYS',
  'DETOUR',
  'ADDITIONAL_SERVICE',
  'NO_EFFECT',
  'ACCESSIBILITY_ISSUE'
];

const CAUSES: readonly Alert['cause'][] = [
  'CONSTRUCTION',
  'HOLIDAY',
  'MAINTENANCE',
  'OTHER_CAUSE',
  'STRIKE',
  'TECHNICAL_PROBLEM'
];

const timeAt = (minutes: string): Date | undefined =>
  minutes === '' ? undefined : new Date(DEPARTURE.getTime() + Number(minutes) * MINUTE);

const alertOf = ({
  line = '',
  effect = '',
  cause = '',
  stop = '',
  from = '',
  until = ''
}: Record<string, string>): LineAlert => {
  const [start, end] = [timeAt(from), timeAt(until)];
  return {
    line,
    effect: EFFECTS.find((known) => known === effect) ?? 'UNKNOWN_EFFECT',
    cause: CAUSES.find((known) => known === cause) ?? 'UNKNOWN_CAUSE',
    ...(start === undefined ? {} : { start }),
    ...(end === undefined ? {} : { end }),
    ...(stop === '' ? {} : { stop })
  };
};

Given('the service gives these traffic alerts:', function theServiceGivesAlerts(this: ServiceWorld, table: DataTable) {
  this.alerts = table.hashes().map(alertOf);
});

const PREFIXES: Readonly<Record<LineKind, string>> = { subway: 'M', rail: 'RER', tram: 'T', bus: 'Bus' };

const nameOf = ({ kind, name }: { readonly kind: LineKind; readonly name: string }): string => `${PREFIXES[kind]} ${name}`;

Then('the proposals warn:', function theProposalsWarn(this: FindRouteWorld, table: DataTable) {
  assert.deepEqual(
    (routed(this).proposals ?? []).map(({ route, warning }) => ({
      lines: route.legs.flatMap(({ ride }) => (ride === undefined ? [] : [nameOf(ride.line)])).join(' > '),
      warning: warning === undefined ? '' : [nameOf(warning.line), warning.level, warning.stop ?? ''].join(' ').trim()
    })),
    table.hashes()
  );
});

Then('the ride on {string} tells:', function theRideTells(this: FindRouteWorld, line: string, table: DataTable) {
  const ride = routed(this).routes.transit?.legs.find((leg) => leg.ride !== undefined && nameOf(leg.ride.line) === line)?.ride;
  assert.deepEqual(
    (ride?.alerts ?? []).map((alert) => ({ level: levelOf(alert), cause: alert.cause, stop: alert.stop ?? '' })),
    table.hashes()
  );
});
