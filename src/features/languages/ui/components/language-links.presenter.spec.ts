import { describe, expect, it } from 'vitest';
import { languageLinksOf } from './language-links.presenter';

describe('language links presenter', () => {
  it('links the same page in each locale', () => {
    expect(languageLinksOf('/privacy').map(({ href }) => href)).toEqual(['/privacy', '/fr/privacy']);
  });

  it('marks each link with the language of its locale', () => {
    expect(languageLinksOf('/privacy').map(({ lang }) => lang)).toEqual(['en', 'fr']);
  });

  it('names each language in its own language', () => {
    expect(languageLinksOf('/privacy').map(({ text }) => text)).toEqual(['English', 'Français']);
  });

  it('marks the link of the current locale', () => {
    expect(languageLinksOf('/privacy').map(({ current }) => current)).toEqual([true, false]);
  });
});
