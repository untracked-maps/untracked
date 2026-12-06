const KEY_DERIVATION = { name: 'Argon2id', memory: 19_456, passes: 2, parallelism: 1 } as const;

const CIPHER = 'AES-GCM';

const KEY_BYTES = 32;

const sealingKey = async (password: string, salt: Uint8Array, usage: KeyUsage): Promise<CryptoKey> => {
  const { argon2idAsync } = await import('@noble/hashes/argon2.js');
  const derived = await argon2idAsync(password, salt, {
    m: KEY_DERIVATION.memory,
    t: KEY_DERIVATION.passes,
    p: KEY_DERIVATION.parallelism,
    dkLen: KEY_BYTES
  });
  return crypto.subtle.importKey('raw', new Uint8Array(derived), CIPHER, false, [usage]);
};

export { CIPHER, KEY_DERIVATION, sealingKey };
