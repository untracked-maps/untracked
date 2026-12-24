import { describe, expect, it } from 'vitest';
import { keepFragment } from './keep-fragment';

const hrefAfterClick = (href: string, hash: string, kept = true): string => {
  const link = new URL(href);
  keepFragment({ hash }, kept)({ currentTarget: link });
  return link.href;
};

describe('a link that keeps the fragment of the page', () => {
  it('leads to the same view as the page', () => {
    expect(hrefAfterClick('https://untracked.test/fr', '#map=17/48.8606/2.3377')).toBe(
      'https://untracked.test/fr#map=17/48.8606/2.3377'
    );
  });

  it('forgets the fragment of a former click', () => {
    expect(hrefAfterClick('https://untracked.test/fr#map=17/48.8606/2.3377', '')).toBe('https://untracked.test/fr');
  });

  it('stays as it is when it does not keep the fragment', () => {
    expect(hrefAfterClick('https://untracked.test/fr', '#map=17/48.8606/2.3377', false)).toBe('https://untracked.test/fr');
  });
});
