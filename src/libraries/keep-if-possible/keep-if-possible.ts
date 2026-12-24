const keepIfPossible = (storage: Pick<Storage, 'setItem'>, key: string, value: string): boolean => {
  try {
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
};

export { keepIfPossible };
