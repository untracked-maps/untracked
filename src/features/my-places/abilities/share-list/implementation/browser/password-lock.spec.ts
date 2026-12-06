import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { fieldsOf } from '../../../../implementation/browser/stored-places';
import { passwordLock, passwordUnlock } from './backup-file';

const PASSWORD = 'rue des Martyrs';

const CONTENT = '{"dateCreated":"2026-12-06"}';

const ENVELOPE =
  /^\{\n {2}"format": "untracked-maps\.locked-backup",\n {2}"keyDerivation": \{\n {4}"name": "Argon2id",\n {4}"memory": 19456,\n {4}"passes": 2,\n {4}"parallelism": 1,\n {4}"salt": "[\w+/]{22}=="\n {2}\},\n {2}"encryption": \{\n {4}"name": "AES-GCM",\n {4}"iv": "[\w+/]{16}"\n {2}\},\n {2}"data": "[\w+/=]+"\n\}$/u;

const lockedOnce = (): Promise<string> => firstValueFrom(passwordLock(CONTENT, PASSWORD));

const reopened = async (changed: Readonly<Record<string, unknown>>, password = PASSWORD): Promise<string | undefined> =>
  firstValueFrom(passwordUnlock(JSON.stringify({ ...fieldsOf(JSON.parse(await lockedOnce())), ...changed }), password));

const derivation = async (changed: Readonly<Record<string, unknown>>): Promise<Readonly<Record<string, unknown>>> => ({
  keyDerivation: { ...fieldsOf(fieldsOf(JSON.parse(await lockedOnce()))['keyDerivation']), ...changed }
});

describe('a backup locked by a password', () => {
  it('is opened by its password', async () => {
    expect(await firstValueFrom(passwordUnlock(await lockedOnce(), PASSWORD))).toBe(CONTENT);
  });

  it('is not opened by another password', async () => {
    expect(await reopened({}, 'rue de Rivoli')).toBeUndefined();
  });

  it('tells how it was locked, never what it holds', async () => {
    expect(await lockedOnce()).toMatch(ENVELOPE);
  });

  it('is locked anew each time', async () => {
    expect(await firstValueFrom(passwordLock(CONTENT, PASSWORD))).not.toBe(await lockedOnce());
  });
});

describe('a locked backup refused', () => {
  it('is of another format', async () => {
    await expect(reopened({ format: 'another' })).rejects.toThrow('incomplete');
  });

  it('has another key derivation', async () => {
    await expect(reopened(await derivation({ name: 'PBKDF2' }))).rejects.toThrow('incomplete');
  });

  it('has another memory', async () => {
    await expect(reopened(await derivation({ memory: 65_536 }))).rejects.toThrow('incomplete');
  });

  it('has another cipher', async () => {
    await expect(reopened({ encryption: { name: 'AES-CBC', iv: 'AAAAAAAAAAAAAAAA' } })).rejects.toThrow('incomplete');
  });

  it('has a salt of another length', async () => {
    await expect(reopened(await derivation({ salt: 'AAAA' }))).rejects.toThrow('incomplete');
  });

  it('has an initialisation vector of another length', async () => {
    await expect(reopened({ encryption: { name: 'AES-GCM', iv: 'AAAA' } })).rejects.toThrow('incomplete');
  });

  it('holds data that is not text', async () => {
    await expect(reopened({ data: 12 })).rejects.toThrow('incomplete');
  });
});
