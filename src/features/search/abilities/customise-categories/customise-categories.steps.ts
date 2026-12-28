import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { type Observable, of, Subject, type Subscription, throwError } from 'rxjs';
import { type CategoryChoice, isShown, MY_PLACES, ROW_KEYS, type RowKey, rowOf } from '../../domain/categories';
import { GROUP_KEYS, type GroupKey } from './domain/category-groups';
import { addedCategories, type SentCategory } from './domain/category-transfers';
import { type CategoryEdit, customiseCategories } from './domain/customise-categories';

type Visit = {
  readonly edits: Subject<CategoryEdit>;
  readonly subscription: Subscription;
};

type CustomiseCategoriesWorld = World & {
  kept: CategoryChoice;
  refusing: boolean;
  shown: CategoryChoice;
  visit: Visit | undefined;
};

const KNOWN_CATEGORIES: ReadonlySet<string> = new Set(ROW_KEYS);

const KNOWN_GROUPS: ReadonlySet<string> = new Set(GROUP_KEYS);

const isCategory = (value: string): value is RowKey => KNOWN_CATEGORIES.has(value);

const isGroup = (value: string): value is GroupKey => KNOWN_GROUPS.has(value);

const categoryOf = (value: string): RowKey => {
  assert.ok(isCategory(value), `${value} is no category`);
  return value;
};

const groupOf = (value: string): GroupKey => {
  assert.ok(isGroup(value), `${value} is no group`);
  return value;
};

const listed = (names: string): readonly string[] => names.split(', ');

const sentOf = (text: string): SentCategory => {
  const [category = text, name] = text.split(' as ');
  return { category, ...(name === undefined ? {} : { name }) };
};

const storeOn =
  (world: CustomiseCategoriesWorld) =>
  (choice: CategoryChoice): Observable<void> => {
    if (world.refusing) {
      return throwError(() => new Error('The storage is full.'));
    }
    world.kept = choice;
    return of(undefined);
  };

const visitOf = (world: CustomiseCategoriesWorld): Visit => {
  const edits = new Subject<CategoryEdit>();
  const subscription = customiseCategories({ storedChoice: () => of(world.kept), storeChoice: storeOn(world) })({
    edits
  }).subscribe((choice) => {
    world.shown = choice;
  });
  return { edits, subscription };
};

const visiting = (world: CustomiseCategoriesWorld): Visit => {
  world.visit ??= visitOf(world);
  return world.visit;
};

const edited = (world: CustomiseCategoriesWorld, edit: CategoryEdit): void => visiting(world).edits.next(edit);

const shown = (world: CustomiseCategoriesWorld): CategoryChoice => {
  visiting(world);
  return world.shown;
};

const nameIn = (world: CustomiseCategoriesWorld, category: string): string | undefined =>
  shown(world).find((customised) => customised.category === category)?.name;

const keptOn = (world: CustomiseCategoriesWorld, kept: unknown): void => {
  world.kept = Array.isArray(kept) ? kept : [];
  world.refusing = false;
};

Given('no choice of categories on this device', function noChoice(this: CustomiseCategoriesWorld) {
  keptOn(this, []);
});

Given(
  'the categories {string} shown on this device, and no other',
  function theCategoriesShownAlone(this: CustomiseCategoriesWorld, names: string) {
    keptOn(
      this,
      listed(names).map((category) => ({ category: categoryOf(category) }))
    );
  }
);

Given(
  /^the categories "(?<names>[^"]+)" shown on this device(?:, and "(?<hidden>[^"]+)" hidden)?$/u,
  function theCategoriesShown(this: CustomiseCategoriesWorld, names: string, hidden: string | undefined) {
    const others = ROW_KEYS.filter((category) => category !== MY_PLACES && !listed(names).includes(category));
    keptOn(this, [
      ...listed(names).map((category) => ({ category })),
      ...listed(hidden ?? '').map((category) => ({ category, hidden: true })),
      ...others.map((category) => ({ category, hidden: true }))
    ]);
  }
);

Given(
  'the category {string} named {string} on this device',
  function theCategoryNamed(this: CustomiseCategoriesWorld, category: string, name: string) {
    keptOn(this, [{ category: categoryOf(category), name }]);
  }
);

Given('a device that cannot keep a choice of categories', function aDeviceThatCannotKeep(this: CustomiseCategoriesWorld) {
  keptOn(this, []);
  this.refusing = true;
});

When(
  /^the visitor (?<action>shows|hides) the category "(?<category>[^"]+)"$/u,
  function theVisitorShowsOrHides(this: CustomiseCategoriesWorld, action: string, category: string) {
    edited(this, { kind: 'shown', category: categoryOf(category), shown: action === 'shows' });
  }
);

When(
  /^the visitor moves the category "(?<category>[^"]+)" (?<way>up|down)$/u,
  function theVisitorMoves(this: CustomiseCategoriesWorld, category: string, way: string) {
    edited(this, { kind: 'moved', category: categoryOf(category), by: way === 'up' ? -1 : 1 });
  }
);

When(
  'the visitor names the category {string} {string}',
  function theVisitorNames(this: CustomiseCategoriesWorld, category: string, name: string) {
    edited(this, { kind: 'named', category: categoryOf(category), name });
  }
);

When(
  /^the visitor (?<action>shows|hides) every category of "(?<group>[^"]+)"$/u,
  function theVisitorChangesWholeGroup(this: CustomiseCategoriesWorld, action: string, group: string) {
    edited(this, { kind: 'group', group: groupOf(group), shown: action === 'shows' });
  }
);

When('the visitor receives the categories {string}', function theVisitorReceives(this: CustomiseCategoriesWorld, sent: string) {
  edited(this, { kind: 'received', categories: listed(sent).map(sentOf) });
});

When('the visitor goes back to the original categories', function theVisitorResets(this: CustomiseCategoriesWorld) {
  edited(this, { kind: 'reset' });
});

When('the visitor takes the last change back', function theVisitorUndoes(this: CustomiseCategoriesWorld) {
  edited(this, { kind: 'undone' });
});

When('the visitor comes back to the categories later', function theVisitorComesBack(this: CustomiseCategoriesWorld) {
  visiting(this).subscription.unsubscribe();
  this.visit = visitOf(this);
});

Then('the row of categories is {string}', function theRowIs(this: CustomiseCategoriesWorld, names: string) {
  assert.deepEqual(
    rowOf(shown(this)).map(({ category }) => category),
    listed(names)
  );
});

Then('the categories sent to another device are {string}', function theSentAre(this: CustomiseCategoriesWorld, sent: string) {
  assert.deepEqual(addedCategories(shown(this)), listed(sent).map(sentOf));
});

Then('the hidden categories start with {string}', function theHiddenStartWith(this: CustomiseCategoriesWorld, names: string) {
  const hidden = shown(this).filter((customised) => !isShown(customised));
  assert.deepEqual(
    hidden.slice(0, listed(names).length).map(({ category }) => category),
    listed(names)
  );
});

Then(
  'the category {string} is named {string}',
  function theCategoryIsNamed(this: CustomiseCategoriesWorld, category: string, name: string) {
    assert.equal(nameIn(this, category), name);
  }
);

Then(
  'the category {string} has no name of its own',
  function theCategoryHasNoName(this: CustomiseCategoriesWorld, category: string) {
    assert.equal(nameIn(this, category), undefined);
  }
);
