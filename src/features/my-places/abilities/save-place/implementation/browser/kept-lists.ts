type KeptStorage = Pick<Storage, 'getItem'>;

const LISTS_KEY = 'untracked-maps.my-places';

const listsKept = (storage: KeptStorage): boolean => storage.getItem(LISTS_KEY) !== null;

export { LISTS_KEY, listsKept };
