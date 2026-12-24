type DeviceStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const storageInMemory = (): DeviceStorage => {
  const values = new URLSearchParams();
  return {
    getItem: (key) => values.get(key),
    setItem: (key, value): void => values.set(key, value),
    removeItem: (key): void => values.delete(key)
  };
};

const PROBE = 'untracked-maps.probe';

const deviceStorage = (open: () => DeviceStorage): DeviceStorage => {
  try {
    const storage = open();
    storage.getItem(PROBE);
    return storage;
  } catch {
    return storageInMemory();
  }
};

export { type DeviceStorage, deviceStorage, storageInMemory };
