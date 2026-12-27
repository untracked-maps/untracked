import assert from 'node:assert/strict';
import { type DataTable, Given, Then, When, type World } from '@cucumber/cucumber';
import { firstValueFrom, of, throwError } from 'rxjs';
import type { Coordinates, SavedPlace } from '../../domain/place-lists';
import type { Transfer } from '../../domain/transfer';
import type { GooglePlace } from './domain/google-places';
import { type Imported, importPlaces, type ShortcutKind, type Takeout } from './domain/import-places';

type ImportWorld = World & {
  known: readonly SavedPlace[] | undefined;
  takeout: Takeout | undefined;
  imported: Imported | undefined;
  received: { readonly kind: 'transferred'; readonly transfer: Transfer } | undefined;
};

const NO_EXPORT: Takeout = { lists: [], starred: [], labelled: [] };

const coordinatesOf = (position: string): Coordinates => {
  const [latitude, longitude] = position.split(',').map(Number);
  return { latitude: Number(latitude), longitude: Number(longitude) };
};

const notedOf = (note: string | undefined): Pick<GooglePlace, 'note'> => (note === undefined || note === '' ? {} : { note });

const placeOf = ({ place = '', position = '', note }: Readonly<Record<string, string>>): GooglePlace => {
  if (position === '') {
    return { name: place, ...notedOf(note) };
  }
  return { ...(place === '' ? {} : { name: place }), coordinates: coordinatesOf(position), ...notedOf(note) };
};

const placesOf = (table: DataTable): readonly GooglePlace[] => table.hashes().map(placeOf);

const takeoutOf = (world: ImportWorld): Takeout => world.takeout ?? NO_EXPORT;

const imported = async (world: ImportWorld, size: number, readable: boolean): Promise<void> => {
  world.imported = await firstValueFrom(
    importPlaces({
      knownPlaces: () => of(world.known ?? []),
      readTakeout: () => (readable ? of(takeoutOf(world)) : throwError(() => new Error('Not an export.'))),
      starredName: 'Lieux suivis'
    })(of({ size, files: () => of([]) }))
  );
  world.received = world.imported.kind === 'imported' ? { kind: 'transferred', transfer: world.imported.transfer } : undefined;
};

const importedOf = (world: ImportWorld): Extract<Imported, { kind: 'imported' }> => {
  assert.ok(world.imported?.kind === 'imported', `The export was not imported: ${world.imported?.kind}`);
  return world.imported;
};

Given(
  'the export holds the list {string} with:',
  function theExportHoldsList(this: ImportWorld, name: string, table: DataTable) {
    const takeout = takeoutOf(this);
    this.takeout = { ...takeout, lists: [...takeout.lists, { name, places: placesOf(table) }] };
  }
);

Given('the export holds the starred places:', function theExportHoldsStarred(this: ImportWorld, table: DataTable) {
  this.takeout = { ...takeoutOf(this), starred: placesOf(table) };
});

Given(
  'the export holds the favourites {string} with:',
  function theExportHoldsFavourites(this: ImportWorld, name: string, table: DataTable) {
    const takeout = takeoutOf(this);
    this.takeout = { ...takeout, lists: [...takeout.lists, { name, places: placesOf(table), favourites: true }] };
  }
);

Given(
  'the export holds the {word} {string} at {string}',
  function theExportHoldsShortcut(this: ImportWorld, kind: string, name: string, position: string) {
    const takeout = takeoutOf(this);
    const shortcut: ShortcutKind = kind === 'home' ? 'home' : 'work';
    this.takeout = {
      ...takeout,
      labelled: [...takeout.labelled, { shortcut, place: { name, coordinates: coordinatesOf(position) } }]
    };
  }
);

Given('the export holds no place', function theExportHoldsNothing(this: ImportWorld) {
  this.takeout = NO_EXPORT;
});

When('the visitor imports the export', async function theVisitorImports(this: ImportWorld) {
  await imported(this, 1, true);
});

When(
  'the visitor imports the export of {string} bytes',
  async function theVisitorImportsSized(this: ImportWorld, size: string) {
    await imported(this, Number(size), true);
  }
);

When('the visitor imports a file that is no export', async function theVisitorImportsOther(this: ImportWorld) {
  await imported(this, 1, false);
});

Then(
  'they receive the home {string} and the work {string}',
  function theyReceiveHomeAndWork(this: ImportWorld, home: string, work: string) {
    const { shortcuts } = importedOf(this).transfer;
    assert.deepEqual([shortcuts.home?.name, shortcuts.work?.name], [home, work]);
  }
);

Then('they are told {string} was not found', function theyAreToldNotFound(this: ImportWorld, name: string) {
  assert.deepEqual(importedOf(this).notFound, [name]);
});

Then('they are told their lists are missing from the export', function theyAreToldListsMissing(this: ImportWorld) {
  assert.equal(importedOf(this).listsMissing, true);
});

Then('they receive {string} with the note {string}', function theyReceiveNoted(this: ImportWorld, name: string, note: string) {
  const places = importedOf(this).transfer.lists.flatMap((list) => list.places);
  assert.equal(places.find((place) => place.name === name)?.note, note);
});

Then('they are told the file could not be read', function theyAreToldUnreadable(this: ImportWorld) {
  assert.deepEqual(this.imported, { kind: 'unreadable' });
});

Then('they are told the export holds no place', function theyAreToldEmpty(this: ImportWorld) {
  assert.deepEqual(this.imported, { kind: 'empty' });
});

Then('they are told the export is too large', function theyAreToldTooLarge(this: ImportWorld) {
  assert.deepEqual(this.imported, { kind: 'too large' });
});
