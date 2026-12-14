import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { type Observable, of, type Subject, throwError } from 'rxjs';
import type { Mode } from '../../domain/mode';
import type { Directions } from './domain/find-route';
import type { Itinerary, Plan } from './domain/itinerary';
import type { Routed, Unrouted } from './domain/route-choice';
import type { ServiceWorld } from './find-route-service.steps';

type UnroutedWorld = ServiceWorld & { unrouted?: Partial<Record<Mode, Unrouted>> };

type AskingWorld = { readonly directions: Directions; readonly retries: Subject<Mode> };

const unroutedIn = ({ directions }: AskingWorld, mode: Mode): NonNullable<Routed['unrouted']>[Mode] =>
  directions.kind === 'routed' ? directions.unrouted?.[mode] : undefined;

const answered = (
  world: ServiceWorld,
  { mode, query }: { readonly mode: Mode; readonly query: Parameters<Plan>[3] },
  unrouted: Unrouted
): Observable<readonly Itinerary[]> => {
  world.asked = [...(world.asked ?? []), { mode, query }];
  return unrouted === 'none' ? of([]) : throwError(() => new Error('The service does not answer'));
};

const unroutedOr =
  (world: UnroutedWorld, plan: Plan): Plan =>
  (from, to, mode, query): Observable<readonly Itinerary[]> => {
    const unrouted = world.unrouted?.[mode];
    return unrouted === undefined ? plan(from, to, mode, query) : answered(world, { mode, query }, unrouted);
  };

Given('the service finds no route by {string}', function theServiceFindsNoRoute(this: UnroutedWorld, mode: Mode) {
  this.unrouted = { ...this.unrouted, [mode]: 'none' };
});

Given('the service does not answer by {string}', function theServiceDoesNotAnswer(this: UnroutedWorld, mode: Mode) {
  this.unrouted = { ...this.unrouted, [mode]: 'down' };
});

When('the service answers by {string} again', function theServiceAnswersAgain(this: UnroutedWorld, mode: Mode) {
  const { [mode]: _, ...others } = this.unrouted ?? {};
  this.unrouted = others;
});

When('the visitor asks for the route {string} again', function theVisitorAsksAgain(this: AskingWorld, mode: Mode) {
  this.retries.next(mode);
});

Then('the route {string} is not found', function theRouteIsNotFound(this: AskingWorld, mode: Mode) {
  assert.equal(unroutedIn(this, mode), 'none');
});

Then('the service did not answer for the route {string}', function theServiceDidNotAnswer(this: AskingWorld, mode: Mode) {
  assert.equal(unroutedIn(this, mode), 'down');
});

Then('the route {string} is of no use', function theRouteIsOfNoUse(this: AskingWorld, mode: Mode) {
  assert.equal(unroutedIn(this, mode), 'useless');
});

export { type UnroutedWorld, unroutedOr };
