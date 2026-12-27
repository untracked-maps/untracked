import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { addressAtOpening } from './domain/address-at-opening';

type LastViewWorld = World & {
  hash: string;
  written: string;
  address: ReturnType<typeof addressAtOpening>;
};

Given('the app last wrote the hash {string}', function theAppLastWrote(this: LastViewWorld, written: string) {
  this.written = written;
});

When('the app opens on the link', function theAppOpensOnTheLink(this: LastViewWorld) {
  this.address = addressAtOpening({ fragment: this.hash, written: this.written });
});

Then('the app knows the link as its own last view', function theLinkIsItsOwn(this: LastViewWorld) {
  assert.equal(this.address, 'last-view');
});

Then('the app knows the link as a link received', function theLinkWasReceived(this: LastViewWorld) {
  assert.equal(this.address, 'link');
});
