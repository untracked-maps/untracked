import assert from 'node:assert/strict';
import { Then, type World } from '@cucumber/cucumber';
import type { ListInUse } from './domain/lists-in-use';
import type { SavedLists } from './domain/save-place';

type DaysWorld = World & {
  shown: readonly SavedLists[];
};

const FAVOURITES_NAME = 'Favoris';

const inUseNow = (world: DaysWorld): readonly ListInUse[] => world.shown.at(-1)?.inUse ?? [];

const nameOf = ({ list }: ListInUse): string => list.name ?? FAVOURITES_NAME;

Then('their places show {string}', function theirPlacesShow(this: DaysWorld, names: string) {
  assert.equal(inUseNow(this).map(nameOf).join(', '), names);
});

Then(
  /^the list "(?<name>[^"]+)" tells (?:a place added (?<days>\d+) days ago|no place added)$/u,
  function theListTellsAdded(this: DaysWorld, name: string, days: unknown) {
    const used = inUseNow(this).find((inUse) => nameOf(inUse) === name);
    assert.ok(used, `No list is named ${name}`);
    assert.equal(used.addedDaysAgo, typeof days === 'string' ? Number(days) : undefined);
  }
);
