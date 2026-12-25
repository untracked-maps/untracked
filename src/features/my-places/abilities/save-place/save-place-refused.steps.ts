import assert from 'node:assert/strict';
import { Given, Then, type World } from '@cucumber/cucumber';
import type { SavedLists, Told } from './domain/save-place';

type RefusedWorld = World & {
  refusing: boolean;
  shown: readonly SavedLists[];
};

const toldOf = (world: RefusedWorld): Told | undefined => world.shown.at(-1)?.told;

Given('a device that is now full', function aFullDevice(this: RefusedWorld) {
  this.refusing = true;
});

Then('the visitor is told the place could not be saved', function toldPlaceRefused(this: RefusedWorld) {
  assert.deepEqual(toldOf(this), { kind: 'refused', place: true });
});

Then('the visitor is told the change could not be saved', function toldChangeRefused(this: RefusedWorld) {
  assert.deepEqual(toldOf(this), { kind: 'refused', place: false });
});
