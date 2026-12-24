import { describe, expect, it } from 'vitest';
import { type DeviceStorage, deviceStorage, storageInMemory } from './device-storage';

const refused = (): never => {
  throw new DOMException('The browser blocks the data of the site.', 'SecurityError');
};

const holding = (key: string, value: string): DeviceStorage => {
  const storage = storageInMemory();
  storage.setItem(key, value);
  return storage;
};

describe('the storage of the device', () => {
  it('is the one of the browser when it allows it', () => {
    const allowed = storageInMemory();

    expect(deviceStorage(() => allowed)).toBe(allowed);
  });

  it('is empty when the browser refuses it', () => {
    expect(deviceStorage(refused).getItem('theme')).toBeNull();
  });

  it('keeps what it is given, until the app closes, when the browser refuses it', () => {
    const storage = deviceStorage(refused);
    storage.setItem('theme', 'dark');

    expect(storage.getItem('theme')).toBe('dark');
  });

  it('is empty when the browser gives a storage that refuses to be read', () => {
    expect(deviceStorage(() => ({ ...storageInMemory(), getItem: refused })).getItem('theme')).toBeNull();
  });

  it('is empty when the browser refuses to read the keys of the app alone', () => {
    const storage = deviceStorage(() => ({
      ...holding('theme', 'dark'),
      getItem: (key) => (key.startsWith('untracked-maps.') ? refused() : 'dark')
    }));

    expect(storage.getItem('theme')).toBeNull();
  });
});

describe('a storage in memory', () => {
  it('forgets what is removed from it', () => {
    const storage = holding('theme', 'dark');
    storage.removeItem('theme');

    expect(storage.getItem('theme')).toBeNull();
  });
});
