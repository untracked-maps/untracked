import { describe, expect, it } from 'vitest';
import type { Place } from '../../../../domain/place';
import { activeOptionIdOf, type Combobox, hasText, isInUse, optionIdOf } from './combobox.presenter';

const MUSEUM: Place = {
  id: 'museum',
  name: 'Musée',
  kind: 'museum',
  address: { postalCode: '75001', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.35, latitude: 48.85 },
  fame: 0
};

const EMPTY: Combobox = { text: '', open: false, active: -1, state: { kind: 'idle' } };

const OFFERING: Combobox = {
  text: 'mus',
  open: true,
  active: -1,
  state: { kind: 'found', query: 'mus', places: [MUSEUM, { ...MUSEUM, id: 'other' }] }
};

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
    expect(optionIdOf('search', 2)).toBe('search-place-2');
  });

  it('name the active option', () => {
    expect(activeOptionIdOf('search', { ...OFFERING, active: 1 })).toBe('search-place-1');
  });

  it('name no option while no place is active', () => {
    expect(activeOptionIdOf('search', OFFERING)).toBeUndefined();
  });

  it('name no option while the list is closed', () => {
    expect(activeOptionIdOf('search', { ...OFFERING, open: false, active: 1 })).toBeUndefined();
  });
});
