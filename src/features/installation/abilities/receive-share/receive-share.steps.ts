import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { BehaviorSubject, defer, EMPTY, Subject } from 'rxjs';
import { prepareToReceive, receiveShare } from './domain/receive-share';

type ShareWorld = World & {
  installsHere?: Subject<void>;
  readyToReceive?: BehaviorSubject<boolean>;
  sharedKept?: BehaviorSubject<string | undefined>;
  textReceived?: BehaviorSubject<string | undefined>;
};

const opened = (world: ShareWorld, isInstalledApp: boolean): void => {
  const installs = new Subject<void>();
  const ready = new BehaviorSubject(false);
  prepareToReceive({
    isInstalledApp: () => isInstalledApp,
    installs: () => installs,
    prepare: () =>
      defer(() => {
        ready.next(true);
        return EMPTY;
      })
  })().subscribe();
  world.installsHere = installs;
  world.readyToReceive = ready;
};

const openedWith = (world: ShareWorld, text: string | undefined): void => {
  const kept = new BehaviorSubject(text);
  const received = new BehaviorSubject<string | undefined>(undefined);
  receiveShare({ sharedText: () => kept.value, forget: () => kept.next(undefined) })().subscribe(received);
  world.sharedKept = kept;
  world.textReceived = received;
};

Given('the visitor has the map open in a tab of the browser', function hasTheMapInOneTab(this: ShareWorld) {
  opened(this, false);
});

When('the visitor opens the map in a tab of the browser', function opensTheMapInOneTab(this: ShareWorld) {
  opened(this, false);
});

When('the visitor opens the map in the installed app', function opensTheInstalledApp(this: ShareWorld) {
  opened(this, true);
});

When('the visitor installs the app from that tab', function installsFromThatTab(this: ShareWorld) {
  this.installsHere?.next();
});

When('the app opens with {string} shared to it', function opensWithShare(this: ShareWorld, text: string) {
  openedWith(this, text);
});

When('the app opens with nothing shared to it', function opensWithNothing(this: ShareWorld) {
  openedWith(this, undefined);
});

Then('the app gets ready to receive a shared text', function getsReady(this: ShareWorld) {
  assert.equal(this.readyToReceive?.value, true);
});

Then('the app does not get ready to receive a shared text', function doesNotGetReady(this: ShareWorld) {
  assert.equal(this.readyToReceive?.value, false);
});

Then('the app receives the text {string}', function receivesTheText(this: ShareWorld, text: string) {
  assert.equal(this.textReceived?.value, text);
});

Then('the app receives no text', function receivesNoText(this: ShareWorld) {
  assert.equal(this.textReceived?.value, undefined);
});

Then('the app no longer keeps the shared text', function noLongerKeeps(this: ShareWorld) {
  assert.equal(this.sharedKept?.value, undefined);
});
