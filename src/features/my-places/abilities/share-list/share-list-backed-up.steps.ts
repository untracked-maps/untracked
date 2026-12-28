import assert from 'node:assert/strict';
import { Then, When, type World } from '@cucumber/cucumber';
import { firstValueFrom, type Observable, of, throwError } from 'rxjs';
import type { PlaceList, SavedPlace } from '../../domain/place-lists';
import type { Shortcuts } from '../../domain/shortcuts';
import type { SentCategory } from '../../domain/transfer';
import { backUpPlaces, type Opened, type Restored, restoreBackup } from './domain/back-up-places';
import type { Missing } from './domain/found-places';
import type { Received } from './domain/share-list';
import type { TransferLink } from './domain/transfer-places';

type BackupWorld = World & {
  known: readonly SavedPlace[];
  kept: readonly PlaceList[] | undefined;
  shortcuts: Shortcuts | undefined;
  categories: readonly SentCategory[] | undefined;
  files: ReadonlyMap<string, Opened> | undefined;
  unlocked: ReadonlyMap<string, string> | undefined;
  backup: string | undefined;
  restored: Restored | undefined;
  received: Received | undefined;
};

const BACKUP_DATE = '2026-12-06';

const backedUp = async (world: BackupWorld, date: string, password: string | undefined): Promise<void> => {
  world.backup = await firstValueFrom(
    backUpPlaces({
      writeBackup: (backup) => {
        world.files = new Map([['backup', { kind: 'plain', backup }]]);
        return of('backup');
      },
      lock: (content, locking) => {
        world.files = new Map([...(world.files ?? []), ['locked', { kind: 'locked' }]]);
        world.unlocked = new Map([[locking, content]]);
        return of('locked');
      },
      favouritesName: 'Favoris'
    })(
      of({
        kept: { lists: world.kept ?? [], shortcuts: world.shortcuts ?? { own: [] }, categories: world.categories ?? [] },
        date,
        password
      })
    )
  );
};

const opened = (world: BackupWorld, content: string): Observable<Opened> => {
  const file = world.files?.get(content);
  return file === undefined ? throwError(() => new Error('Not a backup.')) : of(file);
};

const restored = async (
  world: BackupWorld,
  file: { readonly size: number; readonly content: string; readonly password: string | undefined }
): Promise<void> => {
  world.restored = await firstValueFrom(
    restoreBackup({
      knownPlaces: () => of(world.known),
      readBackup: (content) => opened(world, content),
      unlock: (_content, password) => of(world.unlocked?.get(password))
    })(of({ size: file.size, content: () => of(file.content), password: file.password }))
  );
  world.received = world.restored.kind === 'restored' ? { kind: 'transferred', transfer: world.restored.transfer } : undefined;
};

When('the visitor backs up their places on {string}', async function theVisitorBacksUp(this: BackupWorld, date: string) {
  await backedUp(this, date, undefined);
});

When(
  'the visitor backs up their places with the password {string}',
  async function theVisitorLocks(this: BackupWorld, password: string) {
    await backedUp(this, BACKUP_DATE, password);
  }
);

When('they restore the backup on another device', async function theyRestore(this: BackupWorld) {
  await restored(this, { size: 1, content: this.backup ?? '', password: undefined });
});

When(
  'they restore the backup with the password {string}',
  async function theyRestoreWithPassword(this: BackupWorld, password: string) {
    await restored(this, { size: 1, content: this.backup ?? '', password });
  }
);

When('they restore the backup as a file of {int} bytes', async function theyRestoreOfSize(this: BackupWorld, size: number) {
  await restored(this, { size, content: this.backup ?? '', password: undefined });
});

When('the visitor restores a file that is not a backup', async function theVisitorRestoresAnother(this: BackupWorld) {
  await restored(this, { size: 1, content: 'holiday.jpg', password: undefined });
});

Then('they are told the backup was made on {string}', function theyAreToldTheDate(this: BackupWorld, date: string) {
  assert.equal(this.restored?.kind === 'restored' ? this.restored.date : undefined, date);
});

Then('there is no backup', function thereIsNoBackup(this: BackupWorld) {
  assert.deepEqual([this.backup, this.files], [undefined, undefined]);
});

Then('they are asked for the password of the backup', function theyAreAsked(this: BackupWorld) {
  assert.deepEqual(this.restored, { kind: 'protected' });
});

Then('they are told the password is wrong', function theyAreToldWrong(this: BackupWorld) {
  assert.deepEqual(this.restored, { kind: 'wrong password' });
});

Then('they are told the file is not a backup', function theyAreToldItIsNoBackup(this: BackupWorld) {
  assert.deepEqual(this.restored, { kind: 'not a backup' });
});

When('the app now knows {string}', function theAppNowKnows(this: BackupWorld, names: string) {
  const kept = names.split(', ');
  this.known = this.known.filter(({ name }) => kept.includes(name));
});

When('the app now names {string} {string}', function theAppNowNames(this: BackupWorld, before: string, after: string) {
  this.known = this.known.map((place) => (place.name === before ? { ...place, name: after } : place));
});

When(
  'the visitor restores an earlier backup of {string} with {string} and the home {string}',
  async function theyRestoreEarlier(this: BackupWorld, name: string, places: string, home: string) {
    const link: TransferLink = {
      lists: [
        {
          name,
          icon: 'star',
          colour: '#E0862F',
          places: places
            .toLowerCase()
            .split(', ')
            .map((id) => ({ id }))
        }
      ],
      home: { id: home.toLowerCase() },
      own: []
    };
    this.files = new Map([['earlier', { kind: 'plain', backup: { link, date: BACKUP_DATE } }]]);
    await restored(this, { size: 1, content: 'earlier', password: undefined });
  }
);

const missingIn = (world: BackupWorld): Missing | undefined =>
  world.restored?.kind === 'restored' ? world.restored.missing : undefined;

const sourceName = (from: Missing['from'][number]): string => (typeof from === 'string' ? from : from.name);

Then('they are told no place is missing', function theyMissNothing(this: BackupWorld) {
  assert.deepEqual(missingIn(this), { places: 0, from: [] });
});

Then(
  'they are told {int} places are missing from {string}',
  function theyMiss(this: BackupWorld, places: number, from: string) {
    assert.deepEqual([missingIn(this)?.places, missingIn(this)?.from.map(sourceName).join(', ')], [places, from]);
  }
);
