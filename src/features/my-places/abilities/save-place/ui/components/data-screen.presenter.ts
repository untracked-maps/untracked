import type { Observable } from 'rxjs';
import { m } from '#i18n/messages';
import type { TransferSent } from './transfer.presenter';

type DataShown = 'transfer' | 'backup' | 'restore' | 'import';

type Transfer = {
  readonly link: () => Observable<string | undefined>;
  readonly onSend: (sent: TransferSent) => void;
};

type Backup = {
  readonly last: Observable<string>;
  readonly holdsPlaces: () => Observable<boolean>;
  readonly backUp: (password: string | undefined) => Observable<File | undefined>;
  readonly share: (file: File) => Observable<'shared' | 'cancelled' | 'refused'>;
  readonly onSaved: () => void;
  readonly restore: (chosen: {
    readonly size: number;
    readonly content: () => Observable<string>;
    readonly password: string | undefined;
  }) => Observable<'restored' | 'protected' | 'wrong password' | 'not a backup'>;
  readonly importPlaces: (files: readonly File[]) => Observable<'imported' | 'unreadable' | 'empty' | 'too large'>;
};

const TITLES: Readonly<Record<DataShown, () => string>> = {
  transfer: m.my_places_transfer_title,
  backup: m.my_places_backup_title,
  restore: m.my_places_restore_title,
  import: m.my_places_import_title
};

const titleOf = (shown: DataShown): string => TITLES[shown]();

export { type Backup, type DataShown, type Transfer, titleOf };
