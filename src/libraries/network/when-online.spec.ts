import { describe, expect, it } from 'vitest';
import { onceOnline } from './when-online';

describe('what is loaded once online', () => {
  it('comes when it is asked for', async () => {
    expect(await onceOnline(() => Promise.resolve('the file'))()).toBe('the file');
  });

  it('is asked for anew each time', async () => {
    const files = ['the first file', 'the second file'];
    const load = onceOnline(() => Promise.resolve(files.shift()));
    await load();

    expect(await load()).toBe('the second file');
  });
});
