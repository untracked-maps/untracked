import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { concat, map, NEVER, type Observable, of, timer } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { awaitedTrips } from './domain/awaited-trip';
import type { TripAsked } from './domain/find-route';

type AwaitedWorld = World & {
  awaited: TripAsked;
  told: readonly unknown[];
};

const SECOND = 1000;

const toldIn = (awaited: TripAsked, opened: Observable<boolean>, during: number): readonly unknown[] => {
  const told: unknown[] = [];
  const scheduler = new TestScheduler(() => undefined);
  scheduler.run(() => {
    const waiting = awaitedTrips({ trips: concat(of(awaited), NEVER), opened }).subscribe(() => {
      told.push(awaited);
    });
    scheduler.schedule(() => waiting.unsubscribe(), during);
  });
  return told;
};

Given('the visitor has asked for directions to {string}', function theVisitorHasAsked(this: AwaitedWorld, name: string) {
  this.awaited = {
    trip: { from: { kind: 'position' }, to: { kind: 'point', name, at: { longitude: 2.36, latitude: 48.86 } } },
    mode: undefined
  };
});

When('the route has not opened after {int} seconds', function theRouteHasNotOpened(this: AwaitedWorld, seconds: number) {
  this.told = toldIn(this.awaited, NEVER, seconds * SECOND);
});

When('the route opens after {int} milliseconds', function theRouteOpensAfter(this: AwaitedWorld, wait: number) {
  this.told = toldIn(this.awaited, timer(wait).pipe(map(() => true)), SECOND);
});

Then('the visitor is told that the route is loading', function theVisitorIsTold(this: AwaitedWorld) {
  assert.deepEqual(this.told, [this.awaited]);
});

Then('the visitor is not told that the route is loading', function theVisitorIsNotTold(this: AwaitedWorld) {
  assert.deepEqual(this.told, []);
});
