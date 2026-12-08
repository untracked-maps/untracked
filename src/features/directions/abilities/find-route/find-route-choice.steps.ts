import assert from 'node:assert/strict';
import { type DataTable, Given, Then, When } from '@cucumber/cucumber';
import { minutesOf } from './domain/itinerary';
import type { Compared } from './domain/route-choice';
import { type FindRouteWorld, routed } from './find-route.steps';

const unitsOf = (count: number, unit: string): string => `${count} ${unit}${count === 1 ? '' : 's'}`;

const sayingOf = (compared: Compared): string => {
  if (compared.kind === 'as long') {
    return compared.longer > 0 ? `the same time and ${compared.longer} metres more` : 'the same time';
  }
  return `${unitsOf(compared.minutes, 'minute')} ${compared.kind === 'slower' ? 'more' : 'less'}`;
};

Given('the routes on foot take:', function theRoutesOnFootTake(this: FindRouteWorld, table: DataTable) {
  const [first, ...others] = table
    .hashes()
    .map(({ minutes, metres }) => ({ minutes: Number(minutes), metres: Number(metres) }));
  this.onFoot = first === undefined ? undefined : [first, ...others];
});

When(
  'the visitor chooses the other route of {int} minutes',
  function theVisitorChoosesAnotherRoute(this: FindRouteWorld, minutes: number) {
    this.ranks.next(routed(this).others.find(({ route }) => minutesOf(route) === minutes)?.rank ?? -1);
  }
);

Then('the route chosen is the fastest', function theRouteChosenIsTheFastest(this: FindRouteWorld) {
  assert.equal(routed(this).fastest, true);
});

Then('the route chosen is not called the fastest', function theRouteChosenIsNotTheFastest(this: FindRouteWorld) {
  assert.equal(routed(this).fastest, false);
});

Then('there is no other route', function thereIsNoOtherRoute(this: FindRouteWorld) {
  assert.deepEqual(routed(this).others, []);
});

Then('the other routes are:', function theOtherRoutesAre(this: FindRouteWorld, table: DataTable) {
  assert.deepEqual(
    routed(this).others.map(({ route, compared }) => ({ minutes: String(minutesOf(route)), compared: sayingOf(compared) })),
    table.hashes()
  );
});
