const LIST_KEY = 'list';

const holdsList = (fragment: string): boolean => new URLSearchParams(fragment).has(LIST_KEY);

export { holdsList, LIST_KEY };
