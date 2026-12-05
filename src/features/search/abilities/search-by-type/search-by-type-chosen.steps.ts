import assert from 'node:assert/strict';
import { Given, type World } from '@cucumber/cucumber';
import { type CategoryChoice, ROW_KEYS, type RowKey } from '../../domain/categories';

type ChosenWorld = World & {
  choice: CategoryChoice | undefined;
};

const CATEGORIES: ReadonlySet<string> = new Set(ROW_KEYS);

const isKey = (value: string): value is RowKey => CATEGORIES.has(value);

const keyOf = (value: string): RowKey => {
  assert.ok(isKey(value), `${value} is no category`);
  return value;
};

Given('the row of categories shows {string}', function theRowShows(this: ChosenWorld, categories: string) {
  this.choice = categories.split(', ').map((category) => ({ category: keyOf(category) }));
});

Given(
  'the visitor named the category {string} {string}',
  function theVisitorNamed(this: ChosenWorld, category: string, name: string) {
    this.choice = [{ category: keyOf(category), name }];
  }
);
