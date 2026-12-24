import { describe, expect, it } from 'vitest';
import { keepFragment } from './keep-fragment';

const hrefAfterClick = (href: string, hash: string): string => {
  const link = new URL(href);
  keepFragment({ hash })({ currentTarget: link });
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
});
