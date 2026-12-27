import { viewOfFragment } from './view-fragment';

type AddressAtOpening = 'nothing' | 'last-view' | 'link';

type LastAddress = {
  readonly fragment: string;
  readonly written: string | undefined;
};

const isViewAlone = (fragment: string): boolean => viewOfFragment(fragment) !== undefined && !fragment.includes('&');

const addressAtOpening = ({ fragment, written }: LastAddress): AddressAtOpening => {
  if (fragment === '') {
    return 'nothing';
  }
  return fragment === written && isViewAlone(fragment) ? 'last-view' : 'link';
};

export { addressAtOpening };
