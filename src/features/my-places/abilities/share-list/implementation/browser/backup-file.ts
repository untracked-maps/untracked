import { catchError, defer, map, type Observable, of } from 'rxjs';
import { fieldsOf } from '../../../../implementation/browser/stored-places';
import type { Lock, Opened, ReadBackup, Unlock, WriteBackup } from '../../domain/back-up-places';
import { isIncomplete } from './list-link';
import { transferItemOf, transferLinkOf } from './transfer-link';

const CONTEXT = 'https://schema.org';

const LOCKED_FORMAT = 'untracked-maps.locked-backup';

const DAY = /^\d{4}-\d{2}-\d{2}$/u;

const INDENT = 2;

const openedOf = (value: unknown): Opened => {
  const { '@context': context, dateCreated: date, format } = fieldsOf(value);
  if (format === LOCKED_FORMAT) {
    return { kind: 'locked' };
  }
  return context === CONTEXT && typeof date === 'string' && DAY.test(date)
    ? { kind: 'plain', backup: { link: transferLinkOf(value), date } }
    : isIncomplete();
};

const writtenBackup: WriteBackup = ({ link, date }): Observable<string> =>
  of(JSON.stringify({ '@context': CONTEXT, ...transferItemOf(link), dateCreated: date }, undefined, INDENT));

const backupRead: ReadBackup = (content): Observable<Opened> => defer(() => of(openedOf(JSON.parse(content))));

const KEY_DERIVATION = { name: 'Argon2id', memory: 19_456, passes: 2, parallelism: 1 } as const;

const CIPHER = 'AES-GCM';

const SALT_BYTES = 16;

const IV_BYTES = 12;

const KEY_BYTES = 32;

type Sealed = {
  readonly salt: Uint8Array<ArrayBuffer>;
  readonly iv: Uint8Array<ArrayBuffer>;
  readonly data: Uint8Array<ArrayBuffer>;
};

const base64Of = (bytes: Uint8Array): string => btoa(Array.from(bytes, (byte) => String.fromCodePoint(byte)).join(''));

const bytesOf = (text: unknown, length?: number): Uint8Array<ArrayBuffer> => {
  const bytes = typeof text === 'string' ? Uint8Array.from(atob(text), (sign) => sign.charCodeAt(0)) : isIncomplete();
  return length === undefined || bytes.length === length ? bytes : isIncomplete();
};

const randomBytes = (length: number): Uint8Array<ArrayBuffer> => crypto.getRandomValues(new Uint8Array(length));

const keyOf = async (password: string, salt: Uint8Array, usage: KeyUsage): Promise<CryptoKey> => {
  const { argon2idAsync } = await import('@noble/hashes/argon2.js');
  const derived = await argon2idAsync(password, salt, {
    m: KEY_DERIVATION.memory,
    t: KEY_DERIVATION.passes,
    p: KEY_DERIVATION.parallelism,
    dkLen: KEY_BYTES
  });
  return crypto.subtle.importKey('raw', new Uint8Array(derived), CIPHER, false, [usage]);
};

const isKnownDerivation = (value: unknown): boolean => {
  const fields = fieldsOf(value);
  return Object.entries(KEY_DERIVATION).every(([name, expected]) => fields[name] === expected);
};

const sealedOf = (content: string): Sealed => {
  const { format, keyDerivation, encryption, data } = fieldsOf(JSON.parse(content));
  const { name, iv } = fieldsOf(encryption);
  return format === LOCKED_FORMAT && isKnownDerivation(keyDerivation) && name === CIPHER
    ? { salt: bytesOf(fieldsOf(keyDerivation)['salt'], SALT_BYTES), iv: bytesOf(iv, IV_BYTES), data: bytesOf(data) }
    : isIncomplete();
};

const locked = async (content: string, password: string): Promise<string> => {
  const salt = randomBytes(SALT_BYTES);
  const iv = randomBytes(IV_BYTES);
  const key = await keyOf(password, salt, 'encrypt');
  const data = await crypto.subtle.encrypt({ name: CIPHER, iv }, key, new TextEncoder().encode(content));
  return JSON.stringify(
    {
      format: LOCKED_FORMAT,
      keyDerivation: { ...KEY_DERIVATION, salt: base64Of(salt) },
      encryption: { name: CIPHER, iv: base64Of(iv) },
      data: base64Of(new Uint8Array(data))
    },
    undefined,
    INDENT
  );
};

const unlocked = async (content: string, password: string): Promise<string | undefined> => {
  const { salt, iv, data } = sealedOf(content);
  const key = await keyOf(password, salt, 'decrypt');
  return crypto.subtle.decrypt({ name: CIPHER, iv }, key, data).then(
    (opened) => new TextDecoder().decode(opened),
    () => undefined
  );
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
