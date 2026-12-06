import { describe, expect, it } from 'vitest';
import { sealingKey } from './sealing-key';

describe('the key that seals a backup', () => {
  it('never leaves the browser', async () => {
    expect((await sealingKey('rue des Martyrs', new Uint8Array(16), 'encrypt')).extractable).toBe(false);
  });
});
