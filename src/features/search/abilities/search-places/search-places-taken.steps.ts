import assert from 'node:assert/strict';
import { Then, When } from '@cucumber/cucumber';
import { type EnteredWorld, enter } from './search-places-entered.steps';

When('the visitor takes the first place for {string}', function theVisitorTakesTheFirst(this: EnteredWorld, query: string) {
  enter(this, '- 300ms e', query);
});

When(
  'the visitor types {string} and takes the first place at once',
  function theVisitorTypesAndTakesAtOnce(this: EnteredWorld, query: string) {
    enter(this, '-e', query);
  }
);

Then('{string} at longitude {float} is taken', function thePlaceIsTaken(this: EnteredWorld, name: string, longitude: number) {
  assert.deepEqual(
    this.taken.map((found) => [found.name, found.coordinates.longitude]),
    [[name, longitude]]
  );
});

Then('no place is taken', function noPlaceIsTaken(this: EnteredWorld) {
  assert.deepEqual(this.taken, []);
});
