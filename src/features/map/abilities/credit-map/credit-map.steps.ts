import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { Subject } from 'rxjs';
import { creditMap } from './domain/credit-map';

type CreditWorld = World & {
  moves: Subject<void>;
  folded: boolean;
};

Given('the visitor has not moved the map yet', function theVisitorHasNotMovedTheMap(this: CreditWorld) {
  this.moves = new Subject<void>();
  creditMap({ moves: this.moves }).subscribe((folded) => {
    this.folded = folded;
  });
});

When('the visitor pans the map', function theVisitorPansTheMap(this: CreditWorld) {
  this.moves.next();
});

Then('the credit of the map is shown', function theCreditIsShown(this: CreditWorld) {
  assert.equal(this.folded, false);
});

Then('the credit of the map is folded away', function theCreditIsFoldedAway(this: CreditWorld) {
  assert.equal(this.folded, true);
});
