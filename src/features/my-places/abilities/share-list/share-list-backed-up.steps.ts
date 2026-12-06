import assert from 'node:assert/strict';
import { Then, When, type World } from '@cucumber/cucumber';
import { firstValueFrom, type Observable, of, throwError } from 'rxjs';
import type { PlaceList, SavedPlace } from '../../domain/place-lists';
import type { Shortcuts } from '../../domain/shortcuts';
import { backUpPlaces, type Opened, type Restored, restoreBackup } from './domain/back-up-places';
import type { Received } from './domain/share-list';

type BackupWorld = World & {
  known: readonly SavedPlace[];
  kept: readonly PlaceList[] | undefined;
  shortcuts: Shortcuts | undefined;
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
      knownPlaces: () => of(world.known),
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
    })(of({ kept: { lists: world.kept ?? [], shortcuts: world.shortcuts ?? { own: [] } }, date, password }))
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
