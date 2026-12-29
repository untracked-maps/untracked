import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { from, lastValueFrom, of } from 'rxjs';
import { offerReload } from './domain/offer-reload';

type ReloadWorld = World & {
  missed: readonly string[];
  online: readonly boolean[];
  busy: readonly boolean[];
};

const offeredLast = ({ missed, online, busy }: ReloadWorld): Promise<boolean> =>
  lastValueFrom(offerReload({ online: () => from(online) })({ missed: of(...missed), busy: from(busy) }));

Given('the visitor uses the app with the network', function theVisitorHasTheNetwork(this: ReloadWorld) {
  this.missed = [];
  this.online = [true];
  this.busy = [false];
});

When('a part of the app is missed', function aPartIsMissed(this: ReloadWorld) {
  this.missed = ['a file'];
});

When('the network leaves the visitor', function theNetworkLeaves(this: ReloadWorld) {
  this.online = [...this.online, false];
});

When('the network comes back to the visitor', function theNetworkComesBack(this: ReloadWorld) {
  this.online = [...this.online, true];
});

When('the visitor is told something else', function theVisitorIsToldSomethingElse(this: ReloadWorld) {
  this.busy = [...this.busy, true];
});

When('the other message is gone', function theOtherMessageIsGone(this: ReloadWorld) {
  this.busy = [...this.busy, false];
});

Then('the visitor is offered to reload the app', async function theVisitorIsOfferedToReload(this: ReloadWorld) {
  assert.equal(await offeredLast(this), true);
});

Then('the visitor is not offered to reload the app', async function theVisitorIsNotOfferedToReload(this: ReloadWorld) {
  assert.equal(await offeredLast(this), false);
});
