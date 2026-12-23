import { catchError, defer, map, type Observable, of } from 'rxjs';
import { whenOnline } from '#libraries/network/when-online';
import { fieldsOf } from '../../../../implementation/browser/stored-places';
import type { Lock, Opened, ReadBackup, Unlock, WriteBackup } from '../../domain/back-up-places';
import { isIncomplete } from './list-link';
import { ARGON2ID, sealingKey } from './sealing-key';
import { transferItemOf, transferLinkOf } from './transfer-link';

const CONTEXT = 'https://schema.org';

const DAY = /^\d{4}-\d{2}-\d{2}$/u;

const INDENT = 2;

const openedOf = (value: unknown): Opened => {
  const { '@context': context, dateCreated: date, ciphertext } = fieldsOf(value);
  if (ciphertext !== undefined) {
    return { kind: 'locked' };
  }
  return context === CONTEXT && typeof date === 'string' && DAY.test(date)
    ? { kind: 'plain', backup: { link: transferLinkOf(value), date } }
    : isIncomplete();
};

const writtenBackup: WriteBackup = ({ link, date }): Observable<string> =>
  of(JSON.stringify({ '@context': CONTEXT, ...transferItemOf(link), dateCreated: date }, undefined, INDENT));

const backupRead: ReadBackup = (content): Observable<Opened> => defer(() => of(openedOf(JSON.parse(content))));

const SALT_BYTES = 16;

const ENCRYPTION = { alg: 'dir', enc: 'A256GCM' } as const;

const DECRYPTION_FAILED = 'ERR_JWE_DECRYPTION_FAILED';

type Sealed = {
  readonly protected: string;
  readonly iv: string;
  readonly ciphertext: string;
  readonly tag: string;
};

type Decode = (text: string) => Uint8Array;

const sealedOf = (content: string): Sealed => {
  const { protected: header, iv, ciphertext, tag } = fieldsOf(JSON.parse(content));
  return typeof header === 'string' && typeof iv === 'string' && typeof ciphertext === 'string' && typeof tag === 'string'
    ? { protected: header, iv, ciphertext, tag }
    : isIncomplete();
};

const isKnownDerivation = (fields: Readonly<Record<string, unknown>>): boolean =>
  Object.entries(ARGON2ID).every(([name, expected]) => fields[name] === expected);

const saltOf = (header: Readonly<Record<string, unknown>>, decode: Decode): Uint8Array => {
  const derivation = fieldsOf(header['argon2id']);
  const { salt } = derivation;
  const bytes = isKnownDerivation(derivation) && typeof salt === 'string' ? decode(salt) : isIncomplete();
  return bytes.length === SALT_BYTES ? bytes : isIncomplete();
};

const wrongPassword = (error: unknown): undefined =>
  fieldsOf(error)['code'] === DECRYPTION_FAILED ? undefined : isIncomplete();

const locked = async (content: string, password: string): Promise<string> => {
  const [Encryption, { encode }] = await whenOnline(() =>
    import('jose').then(({ FlattenedEncrypt, base64url }) => [FlattenedEncrypt, base64url] as const)
  );
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const key = await sealingKey(password, salt, 'encrypt');
  const sealed = await new Encryption(new TextEncoder().encode(content))
    .setProtectedHeader({ ...ENCRYPTION, argon2id: { ...ARGON2ID, salt: encode(salt) } })
    .encrypt(key);
  return JSON.stringify(sealed, undefined, INDENT);
};

const unlocked = async (content: string, password: string): Promise<string | undefined> => {
  const [{ decode }, headerOf, decrypted] = await whenOnline(() =>
    import('jose').then(
      ({ base64url, decodeProtectedHeader, flattenedDecrypt }) => [base64url, decodeProtectedHeader, flattenedDecrypt] as const
    )
  );
  const sealed = sealedOf(content);
  const key = await sealingKey(password, saltOf(headerOf(sealed), decode), 'decrypt');
  return decrypted(sealed, key).then(({ plaintext }) => new TextDecoder().decode(plaintext), wrongPassword);
};

const passwordLock: Lock = (content, password): Observable<string> => defer(() => locked(content, password));

const passwordUnlock: Unlock = (content, password): Observable<string | undefined> => defer(() => unlocked(content, password));

type Device = {
  readonly canShare?: (data: ShareData) => boolean;
  readonly share?: (data: ShareData) => Promise<void>;
};

type FileShared = 'shared' | 'cancelled' | 'refused';

type ShareFile = (file: File, title: string) => Observable<FileShared>;

const isCancelled = (error: unknown): boolean => error instanceof DOMException && error.name === 'AbortError';

const fileSharing =
  (device: Device | undefined): ShareFile =>
  (file, title): Observable<FileShared> => {
    const data: ShareData = { files: [file], title };
    const share = device?.share?.bind(device);
    return share === undefined || device?.canShare?.(data) !== true
      ? of('refused')
      : defer(() => share(data)).pipe(
          map(() => 'shared' as const),
          catchError((error: unknown) => of<FileShared>(isCancelled(error) ? 'cancelled' : 'refused'))
        );
  };

const LAST_BACKUP_KEY = 'untracked-maps.last-backup';

const lastBackupRead = (storage: Pick<Storage, 'getItem'>): string | undefined => {
  const day = storage.getItem(LAST_BACKUP_KEY);
  return day !== null && DAY.test(day) ? day : undefined;
};

const lastBackupKept = (storage: Pick<Storage, 'setItem'>, day: string): void => storage.setItem(LAST_BACKUP_KEY, day);

export {
  backupRead,
  type FileShared,
  fileSharing,
  lastBackupKept,
  lastBackupRead,
  passwordLock,
  passwordUnlock,
  type ShareFile,
  writtenBackup
};
