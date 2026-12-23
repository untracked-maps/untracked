import { whenOnline } from '#libraries/network/when-online';

const ARGON2ID = { m: 19_456, t: 2, p: 1 } as const;

const KEY_BYTES = 32;

const sealingKey = async (password: string, salt: Uint8Array, usage: KeyUsage): Promise<CryptoKey> => {
  const argon2idAsync = await whenOnline(() => import('@noble/hashes/argon2.js').then((argon) => argon.argon2idAsync));
  const derived = await argon2idAsync(password, salt, { ...ARGON2ID, dkLen: KEY_BYTES });
  return crypto.subtle.importKey('raw', new Uint8Array(derived), 'AES-GCM', false, [usage]);
};

export { ARGON2ID, sealingKey };
