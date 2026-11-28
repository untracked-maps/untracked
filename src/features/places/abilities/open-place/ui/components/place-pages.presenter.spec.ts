import { describe, expect, it } from 'vitest';
import type { SheetPlace } from '../../domain/open-place';
import { detailsShown, pagesOf, quickActionsShown } from './place-pages.presenter';

const PROCOPE: SheetPlace = { id: 'procope', name: 'Le Procope', coordinates: { longitude: 2.339, latitude: 48.853 } };

describe('the pages of a place', () => {
  it('are none when the place has no link', () => {
    expect(pagesOf(PROCOPE)).toEqual([]);
  });

  it('name the site by its host', () => {
    expect(pagesOf({ ...PROCOPE, website: 'https://www.procope.example/carte' })).toEqual([
      { label: 'Website', link: 'https://www.procope.example/carte', text: 'procope.example' }
    ]);
  });

  it('come in the order website, menu, Instagram, Facebook, with the links of the place', () => {
    expect(
      pagesOf({
        ...PROCOPE,
        facebook: 'procope',
        instagram: 'procope.paris',
        menu: 'procope.example/menu',
        website: 'procope.example'
      }).map(({ label, link, text }) => `${label} ${link} ${text}`)
    ).toEqual([
      'Website https://procope.example procope.example',
      'Menu https://procope.example/menu See the menu',
      'Instagram https://procope.paris @procope.paris',
      'Facebook https://procope procope'
    ]);
  });
});

describe('the details of a place', () => {
  it('are shown when the place has a phone', () => {
    expect(detailsShown({ ...PROCOPE, phone: '+33 1 99 00 12 34' }, undefined)).toBe(true);
  });

  it('are shown when the place has a page', () => {
    expect(detailsShown({ ...PROCOPE, menu: 'procope.example/menu' }, undefined)).toBe(true);
  });

  it('are shown when the place has an address', () => {
    expect(detailsShown(PROCOPE, '13 rue de l’Ancienne-Comédie, 75006 Paris')).toBe(true);
  });

  it('are hidden when the place has nothing to show', () => {
    expect(detailsShown(PROCOPE, undefined)).toBe(false);
  });
});

describe('the quick actions of a place', () => {
  it('are shown when the place has a phone', () => {
    expect(quickActionsShown({ ...PROCOPE, phone: '+33 1 99 00 12 34' })).toBe(true);
  });

  it('are shown when the place has a website', () => {
    expect(quickActionsShown({ ...PROCOPE, website: 'procope.example' })).toBe(true);
  });

  it('are hidden when the place has neither', () => {
    expect(quickActionsShown({ ...PROCOPE, menu: 'procope.example/menu' })).toBe(false);
  });
});
