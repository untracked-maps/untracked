import { catchError, concatMap, map, type Observable, of } from 'rxjs';
import type { Transfer } from '../../../domain/transfer';
import { type Missing, transferFound } from './found-places';
import type { KnownPlaces } from './linked-places';
import { isEmpty, type Kept, type TransferLink, transferPlaces } from './transfer-places';

type Backup = {
  readonly link: TransferLink;
  readonly date: string;
};

type Opened = { readonly kind: 'plain'; readonly backup: Backup } | { readonly kind: 'locked' };

type WriteBackup = (backup: Backup) => Observable<string>;

type ReadBackup = (content: string) => Observable<Opened>;

type Lock = (content: string, password: string) => Observable<string>;

type Unlock = (content: string, password: string) => Observable<string | undefined>;

type BackupAsked = {
  readonly kept: Kept;
  readonly date: string;
  readonly password: string | undefined;
};

type BackupChosen = {
  readonly size: number;
  readonly content: () => Observable<string>;
  readonly password: string | undefined;
};

type Restored =
  | { readonly kind: 'restored'; readonly transfer: Transfer; readonly missing: Missing; readonly date: string }
  | { readonly kind: 'protected' }
  | { readonly kind: 'wrong password' }
  | { readonly kind: 'not a backup' };

type BackUpPlacesPorts = {
  readonly writeBackup: WriteBackup;
  readonly lock: Lock;
  readonly favouritesName: string;
};

type RestoreBackupPorts = {
  readonly knownPlaces: KnownPlaces;
  readonly readBackup: ReadBackup;
  readonly unlock: Unlock;
};

const LARGEST_BACKUP_IN_BYTES = 10_000_000;

const everyPlaceWhole: KnownPlaces = () => of([]);

const NOT_A_BACKUP: Restored = { kind: 'not a backup' };

const holdsPlaces = (kept: Kept): boolean => !isEmpty(kept);

const backUpPlaces =
  ({ writeBackup, lock, favouritesName }: BackUpPlacesPorts) =>
  (asked: Observable<BackupAsked>): Observable<string | undefined> =>
    asked.pipe(
      concatMap(({ kept, date, password }) =>
        transferPlaces({
          knownPlaces: everyPlaceWhole,
          favouritesName,
          writeTransfer: (link) =>
            writeBackup({ link, date }).pipe(
              concatMap((content) => (password === undefined ? of(content) : lock(content, password)))
            )
        })(of(kept))
      )
    );

const restoredFrom =
  (knownPlaces: KnownPlaces) =>
  ({ link, date }: Backup): Observable<Restored> =>
    transferFound(link, knownPlaces).pipe(map((found): Restored => ({ kind: 'restored', ...found, date })));

const unlockedBackup = (
  { readBackup, unlock, knownPlaces }: RestoreBackupPorts,
  content: string,
  password: string
): Observable<Restored> =>
  unlock(content, password).pipe(
    concatMap((unlocked) =>
      unlocked === undefined
        ? of<Restored>({ kind: 'wrong password' })
        : readBackup(unlocked).pipe(
            concatMap((opened) => (opened.kind === 'plain' ? restoredFrom(knownPlaces)(opened.backup) : of(NOT_A_BACKUP)))
          )
    )
  );

const openedBackup = (ports: RestoreBackupPorts, content: string, password: string | undefined): Observable<Restored> =>
  ports.readBackup(content).pipe(
    concatMap((opened) => {
      if (opened.kind === 'plain') {
        return restoredFrom(ports.knownPlaces)(opened.backup);
      }
      return password === undefined ? of<Restored>({ kind: 'protected' }) : unlockedBackup(ports, content, password);
    })
  );

const restoreBackup =
  (ports: RestoreBackupPorts) =>
  (chosen: Observable<BackupChosen>): Observable<Restored> =>
    chosen.pipe(
      concatMap(({ size, content, password }) =>
        size > LARGEST_BACKUP_IN_BYTES
          ? of(NOT_A_BACKUP)
          : content().pipe(
              concatMap((read) => openedBackup(ports, read, password)),
              catchError(() => of(NOT_A_BACKUP))
            )
      )
    );

export {
  type Backup,
  type BackupAsked,
  type BackupChosen,
  backUpPlaces,
  holdsPlaces,
  type Lock,
  type Opened,
  type ReadBackup,
  type Restored,
  restoreBackup,
  type Unlock,
  type WriteBackup
};
