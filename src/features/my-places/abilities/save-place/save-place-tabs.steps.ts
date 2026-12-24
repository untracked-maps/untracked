import assert from 'node:assert/strict';
import { Then, When, type World } from '@cucumber/cucumber';
import type { Subject } from 'rxjs';
import { LIST_COLOURS, type PlaceLists } from '../../domain/place-lists';

type TabsWorld = World & {
  stored: PlaceLists;
  writtenElsewhere: Subject<void>;
};

const FAVOURITES_NAME = 'Favoris';

When('another tab makes the list {string}', function anotherTabMakes(this: TabsWorld, name: string) {
  this.stored = [...this.stored, { id: `list-${this.stored.length}`, name, icon: 'star', colour: LIST_COLOURS[1], places: [] }];
  this.writtenElsewhere.next();
});

Then('the lists kept on this device are {string}', function theListsKept(this: TabsWorld, names: string) {
  assert.equal(this.stored.map(({ name }) => name ?? FAVOURITES_NAME).join(', '), names);
});
