import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { type Observable, of } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import type { Where } from '../../domain/zone';
import { categoryNamedIn, type FindCategory } from './domain/category-words';
import { searchExamples } from './domain/search-examples';

type ExamplesWorld = World & {
  recents: string;
  examples: readonly string[];
  offered: readonly string[];
  where?: Where;
};

const KEPT: Readonly<Record<string, boolean>> = { t: true, f: false };

const offeredIn = (world: ExamplesWorld): readonly string[] => {
  new TestScheduler(assert.deepEqual).run(({ cold, flush }) => {
    searchExamples({
      loadCategoryFinder: (): Observable<FindCategory> => of(categoryNamedIn),
      loadWhereFinder: () => of(() => world.where)
    })(world.examples)({
      wake: of(undefined),
      choice: of([]),
      recentsKept: cold(world.recents, KEPT)
    }).subscribe((examples) => {
      world.offered = examples;
    });
    flush();
  });
  return world.offered;
};

Given('no recent place', function noRecentPlace(this: ExamplesWorld) {
  this.recents = 'f';
});

Given('a recent place', function aRecentPlace(this: ExamplesWorld) {
  this.recents = 't';
});

When('the search field offers the examples {string}', function theFieldOffersExamples(this: ExamplesWorld, examples: string) {
  this.examples = examples.split(', ');
});

When('the visitor clears the recent places', function theVisitorClearsRecentPlaces(this: ExamplesWorld) {
  this.recents = `${this.recents}-f`;
});

Then('the examples offered are {string}', function theExamplesOfferedAre(this: ExamplesWorld, examples: string) {
  assert.deepEqual(offeredIn(this), examples.split(', '));
});

Then('no example is offered', function noExampleIsOffered(this: ExamplesWorld) {
  assert.deepEqual(offeredIn(this), []);
});
