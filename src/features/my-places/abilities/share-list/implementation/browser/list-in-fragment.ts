const LIST_KEY = 'list';

const TRANSFER_KEY = 'transfer';

const holdsLink = (fragment: string): boolean => {
  const parameters = new URLSearchParams(fragment);
  return parameters.has(LIST_KEY) || parameters.has(TRANSFER_KEY);
};

export { holdsLink, LIST_KEY, TRANSFER_KEY };
