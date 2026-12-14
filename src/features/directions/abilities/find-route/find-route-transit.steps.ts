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

When('the visitor opens the proposal {string}', function theVisitorOpensTheProposal(this: FindRouteWorld, lines: string) {
  this.details.next(proposalsOf(this).find(({ route }) => linesOf(route) === lines)?.rank ?? -1);
});

When('the visitor goes back to the proposals', function theVisitorGoesBackToTheProposals(this: FindRouteWorld) {
  this.details.next(undefined);
});

const leavesIn = (world: FindRouteWorld, { departure }: Itinerary): number =>
  (departure.getTime() - (world.now ?? DEPARTURE).getTime()) / MINUTE;

When(
  'the visitor takes the departure leaving in {int} minutes',
  function theVisitorTakesTheDeparture(this: FindRouteWorld, minutes: number) {
    const opened = proposalsOf(this).find(({ route }) => route === routed(this).routes.transit);
    this.departures.next(opened?.departures.findIndex((route) => leavesIn(this, route) === minutes) ?? -1);
  }
);

Then('the detail of the proposal {string} is shown', function theDetailIsShown(this: FindRouteWorld, lines: string) {
  const { detail, routes } = routed(this);
  assert.deepEqual({ detail, lines: routes.transit === undefined ? '' : linesOf(routes.transit) }, { detail: true, lines });
});

Then('no detail is shown', function noDetailIsShown(this: FindRouteWorld) {
  assert.equal(routed(this).detail, undefined);
});

Then('the route "transit" leaves in {int} minute(s)', function theTransitRouteLeavesIn(this: FindRouteWorld, minutes: number) {
  const chosen = routed(this).routes.transit;
  assert.equal(chosen === undefined ? undefined : leavesIn(this, chosen), minutes);
});

Then(
  'the proposal {string} leaves in {int} minutes',
  function theProposalLeavesIn(this: FindRouteWorld, lines: string, minutes: number) {
    const proposal = proposalsOf(this).find(({ route }) => linesOf(route) === lines);
    assert.equal(proposal === undefined ? undefined : leavesIn(this, proposal.route), minutes);
  }
);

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

const legOf = (world: FindRouteWorld, line: string): number =>
  routed(world).routes.transit?.legs.findIndex(({ ride }) => ride?.line.name === line.split(' ')[1]) ?? -1;

When('the visitor frames the ride on {string}', function theVisitorFramesTheRide(this: FindRouteWorld, lines: string) {
  this.steps.next(legOf(this, lines));
});

When('the visitor frames the walk to the first line', function theVisitorFramesTheWalk(this: FindRouteWorld) {
  this.steps.next(0);
});

When('the visitor frames the step after the arrival', function theVisitorFramesBeyond(this: FindRouteWorld) {
  this.steps.next(routed(this).routes.transit?.legs.length ?? 0);
});

When('the visitor frames the whole trip', function theVisitorFramesTheWholeTrip(this: FindRouteWorld) {
  this.steps.next(undefined);
});

Then('the ride on {string} is framed', function theRideIsFramed(this: FindRouteWorld, lines: string) {
  assert.equal(routed(this).step, legOf(this, lines));
});

Then('the walk to the first line is framed', function theWalkIsFramed(this: FindRouteWorld) {
  assert.equal(routed(this).step, 0);
});

Then('no step is framed', function noStepIsFramed(this: FindRouteWorld) {
  assert.equal(routed(this).step, undefined);
});
