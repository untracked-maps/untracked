import { keepIfPossible } from '#libraries/keep-if-possible/keep-if-possible';

type LastAddress = {
  readonly written: () => string | undefined;
  readonly keep: (fragment: string) => void;
};

const LAST_ADDRESS_KEY = 'untracked-maps.last-address';

const lastAddress = (local: Pick<Storage, 'getItem' | 'setItem'>): LastAddress => ({
  written: () => local.getItem(LAST_ADDRESS_KEY) ?? undefined,
  keep: (fragment): void => {
    keepIfPossible(local, LAST_ADDRESS_KEY, fragment);
  }
});

export { lastAddress };
