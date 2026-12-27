import { describe, expect, it } from 'vitest';
import { storageInMemory } from '#libraries/device-storage/device-storage';
import { lastAddress } from './last-address';

const VIEW = 'map=17/48.8606/2.3376';

describe('the last address on the device', () => {
  it('is unknown on a first visit', () => {
    expect(lastAddress(storageInMemory()).written()).toBeUndefined();
  });

  it('is the one kept on an earlier visit', () => {
    const local = storageInMemory();
    lastAddress(local).keep(VIEW);

    expect(lastAddress(local).written()).toBe(VIEW);
  });

  it('is kept under the name of the app', () => {
    const local = storageInMemory();
    lastAddress(local).keep(VIEW);

    expect(local.getItem('untracked-maps.last-address')).toBe(VIEW);
  });
});
