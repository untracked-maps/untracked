import { describe, expect, it } from 'vitest';
import { activeOptionIdOf, type Combobox, hasText, hintThatFits, isInUse, optionIdOf } from './combobox.presenter';

const EMPTY: Combobox<string> = { text: '', open: false, active: -1, options: [] };

const OFFERING: Combobox<string> = { text: 'mus', open: true, active: -1, options: ['museum', 'other'] };

describe('combobox text', () => {
  it('is there once the visitor types', () => {
    expect(hasText(OFFERING)).toBe(true);
  });

  it('is not there while the field is empty', () => {
    expect(hasText({ ...EMPTY, open: true })).toBe(false);
  });
});

describe('combobox in use', () => {
  it('is so while open', () => {
    expect(isInUse({ ...EMPTY, open: true })).toBe(true);
  });

  it('is so while closed on a text', () => {
    expect(isInUse({ ...EMPTY, text: 'mus' })).toBe(true);
  });

  it('is not so while closed and empty', () => {
    expect(isInUse(EMPTY)).toBe(false);
  });
});

describe('combobox option ids', () => {
  it('are made of the id of the field and the index of the option', () => {
    expect(optionIdOf('search', 2)).toBe('search-option-2');
  });

  it('name the active option', () => {
    expect(activeOptionIdOf('search', { ...OFFERING, active: 1 })).toBe('search-option-1');
  });

  it('name no option while none is active', () => {
    expect(activeOptionIdOf('search', OFFERING)).toBeUndefined();
  });

  it('name no option while the list is closed', () => {
    expect(activeOptionIdOf('search', { ...OFFERING, open: false, active: 1 })).toBeUndefined();
  });
});

const HINTS = { long: 'Search a place, an address', short: 'Place or address' };

const widthOf = (text: string): number => text.length * 10;

describe('combobox hint', () => {
  it('is the long one when it fits', () => {
    expect(hintThatFits(HINTS, 260, widthOf)).toBe('Search a place, an address');
  });

  it('is the short one when the long one does not fit', () => {
    expect(hintThatFits(HINTS, 259, widthOf)).toBe('Place or address');
  });
});
