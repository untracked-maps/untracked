import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { fieldsOf } from '../../../../implementation/browser/stored-places';
import { passwordLock, passwordUnlock } from './backup-file';

const PASSWORD = 'rue des Martyrs';

const CONTENT = '{"dateCreated":"2026-12-06"}';

const HEADER = /^\{"alg":"dir","enc":"A256GCM","argon2id":\{"m":19456,"t":2,"p":1,"salt":"[\w-]{22}"\}\}$/u;

const INDENTED = /^\{\n {2}"/u;

const lockedOnce = (): Promise<string> => firstValueFrom(passwordLock(CONTENT, PASSWORD));

const sealedOnce = async (): Promise<Readonly<Record<string, unknown>>> => fieldsOf(JSON.parse(await lockedOnce()));

const headerOf = (sealed: Readonly<Record<string, unknown>>): Readonly<Record<string, unknown>> =>
  fieldsOf(JSON.parse(Buffer.from(String(sealed['protected']), 'base64url').toString()));

const reopened = async (changed: Readonly<Record<string, unknown>>, password = PASSWORD): Promise<string | undefined> =>
  firstValueFrom(passwordUnlock(JSON.stringify({ ...(await sealedOnce()), ...changed }), password));

const reheaded = async (changed: Readonly<Record<string, unknown>>): Promise<Readonly<Record<string, unknown>>> => {
  const header = headerOf(await sealedOnce());
  return { protected: Buffer.from(JSON.stringify({ ...header, ...changed })).toString('base64url') };
};

const derivation = async (changed: Readonly<Record<string, unknown>>): Promise<Readonly<Record<string, unknown>>> =>
  reheaded({ argon2id: { ...fieldsOf(headerOf(await sealedOnce())['argon2id']), ...changed } });

describe('a backup locked by a password', () => {
  it('is opened by its password', async () => {
    expect(await firstValueFrom(passwordUnlock(await lockedOnce(), PASSWORD))).toBe(CONTENT);
  });

  it('is not opened by another password', async () => {
    expect(await reopened({}, 'rue de Rivoli')).toBeUndefined();
  });

  it('is a JSON Web Encryption in the flattened JSON serialisation', async () => {
    expect(Object.keys(await sealedOnce()).toSorted((one, other) => one.localeCompare(other))).toStrictEqual([
      'ciphertext',
      'iv',
      'protected',
      'tag'
    ]);
  });

  it('tells how it was locked in its protected header', async () => {
    expect(JSON.stringify(headerOf(await sealedOnce()))).toMatch(HEADER);
  });

  it('never shows what it holds', async () => {
    expect(await lockedOnce()).not.toContain('dateCreated');
  });

  it('is indented to be read', async () => {
    expect(await lockedOnce()).toMatch(INDENTED);
  });

  it('is locked anew each time', async () => {
    expect(await lockedOnce()).not.toBe(await lockedOnce());
  });

  it('is not opened once its sealed data is damaged', async () => {
    expect(await reopened({ tag: 'AAAAAAAAAAAAAAAAAAAAAA' })).toBeUndefined();
  });
});

describe('a locked backup refused', () => {
  it('has another key management', async () => {
    await expect(reopened(await reheaded({ alg: 'PBES2-HS256+A256KW' }))).rejects.toThrow('incomplete');
  });

  it('has another cipher', async () => {
    await expect(reopened(await reheaded({ enc: 'A128GCM' }))).rejects.toThrow('incomplete');
  });

  it('has no key derivation', async () => {
    await expect(reopened(await reheaded({ argon2id: undefined }))).rejects.toThrow('incomplete');
  });

  it('has another memory', async () => {
    await expect(reopened(await derivation({ m: 65_536 }))).rejects.toThrow('incomplete');
  });

  it('has a salt of another length', async () => {
    await expect(reopened(await derivation({ salt: 'AAAA' }))).rejects.toThrow('incomplete');
  });

  it('has a salt that is not text', async () => {
    await expect(reopened(await derivation({ salt: 16 }))).rejects.toThrow('incomplete');
  });
});

describe('a locked backup of another shape', () => {
  it('holds sealed data that is not text', async () => {
    await expect(reopened({ ciphertext: 12 })).rejects.toThrow('incomplete');
  });

  it('has a protected header that is not text', async () => {
    await expect(reopened({ protected: 12 })).rejects.toThrow('incomplete');
  });

  it('has an initialisation vector that is not text', async () => {
    await expect(reopened({ iv: 12 })).rejects.toThrow('incomplete');
  });

  it('has a tag that is not text', async () => {
    await expect(reopened({ tag: 12 })).rejects.toThrow('incomplete');
  });

  it('has an initialisation vector of another length', async () => {
    await expect(reopened({ iv: 'AAAA' })).rejects.toThrow('incomplete');
  });
});
