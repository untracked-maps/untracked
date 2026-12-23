import { describe, expect, it } from 'vitest';
import { whenOnline } from './when-online';

describe('what this page loads once online', () => {
  it('comes at once', async () => {
    expect(await whenOnline(() => Promise.resolve('the file'))).toBe('the file');
  });

  it('fails where nothing tells of the network', async () => {
    await expect(whenOnline(() => Promise.reject(new Error('missed')))).rejects.toThrow('missed');
  });
});
