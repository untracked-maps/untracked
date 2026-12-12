import assert from 'node:assert/strict';
import { type DataTable, Then, When } from '@cucumber/cucumber';
import type { Itinerary, LineKind } from './domain/itinerary';
import { type FindRouteWorld, routed } from './find-route.steps';
import { DEPARTURE, MINUTE } from './find-route-service.steps';

const PREFIXES: Readonly<Record<LineKind, string>> = { subway: 'M', rail: 'RER', tram: 'T', bus: 'Bus' };

const linesOf = ({ legs }: Itinerary): string =>
  legs.flatMap(({ ride }) => (ride === undefined ? [] : [`${PREFIXES[ride.line.kind]} ${ride.line.name}`])).join(' > ');

const proposalsOf = (world: FindRouteWorld): NonNullable<ReturnType<typeof routed>['proposals']> =>
  routed(world).proposals ?? [];

Then('the proposals are:', function theProposalsAre(this: FindRouteWorld, table: DataTable) {
  const asked = (this.now ?? DEPARTURE).getTime();
  assert.deepEqual(
    proposalsOf(this).map(({ route, departures }) => ({
      lines: linesOf(route),
      leaves: departures.map(({ departure }) => String((departure.getTime() - asked) / MINUTE)).join(', ')
    })),
    table.hashes()
  );
});

When('the visitor chooses the proposal {string}', function theVisitorChoosesTheProposal(this: FindRouteWorld, lines: string) {
  this.ranks.next(proposalsOf(this).find(({ route }) => linesOf(route) === lines)?.rank ?? -1);
});

Then('the proposal chosen is {string}', function theProposalChosenIs(this: FindRouteWorld, lines: string) {
  const chosen = routed(this).routes.transit;
  assert.equal(chosen === undefined ? undefined : linesOf(chosen), lines);
});

Then('the proposals come in this order:', function theProposalsComeInOrder(this: FindRouteWorld, table: DataTable) {
  assert.deepEqual(
    proposalsOf(this).map(({ route }) => ({ lines: linesOf(route) })),
    table.hashes()
  );
});

Then('the proposals are labelled:', function theProposalsAreLabelled(this: FindRouteWorld, table: DataTable) {
  assert.deepEqual(
    proposalsOf(this).map(({ route, label = '' }) => ({ lines: linesOf(route), label })),
    table.hashes()
  );
});

Then('the proposals cost:', function theProposalsCost(this: FindRouteWorld, table: DataTable) {
  assert.deepEqual(
    proposalsOf(this).map(({ route }) => ({
      lines: linesOf(route),
      fare: route.fare === undefined ? '' : `${route.fare.amount.toFixed(2)} ${route.fare.currency}`
    })),
    table.hashes()
  );
});

const toggled = function toggled(this: FindRouteWorld, kind: LineKind): void {
  this.lineKinds.next(kind);
};

When('the visitor removes the transit mode {string}', toggled);

When('the visitor chooses the transit mode {string} again', toggled);

Then('the transit modes chosen are {string}', function theTransitModesChosenAre(this: FindRouteWorld, kinds: string) {
  assert.equal(routed(this).lineKinds.join(', '), kinds);
});

Then('the routes by transit are asked by {string}', function theRoutesByTransitAreAsked(this: FindRouteWorld, kinds: string) {
  assert.equal(this.asked?.findLast(({ mode }) => mode === 'transit')?.query.transitModes?.join(', '), kinds);
});
