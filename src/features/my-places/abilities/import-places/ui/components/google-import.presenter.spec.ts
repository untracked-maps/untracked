import { describe, expect, it } from 'vitest';
import { importedFromText, importTold, starredName } from './google-import.presenter';

const NOTHING_TOLD = { notFound: [], noted: false, listsMissing: false };

describe('what an import tells', () => {
  it('tells nothing when every place was found and kept', () => {
    expect(importTold(NOTHING_TOLD)).toStrictEqual([]);
  });

  it('names the one place not found', () => {
    expect(importTold({ ...NOTHING_TOLD, notFound: ['Chez Janou'] })).toStrictEqual([
      '1 place not found, not added: Chez Janou'
    ]);
  });

  it('names three places not found', () => {
    expect(importTold({ ...NOTHING_TOLD, notFound: ['A', 'B', 'C'] })).toStrictEqual([
      '3 places not found, not added: A, B, C'
    ]);
  });

  it('counts the one place not found beyond three', () => {
    expect(importTold({ ...NOTHING_TOLD, notFound: ['A', 'B', 'C', 'D'] })).toStrictEqual([
      '4 places not found, not added: A, B, C… and 1 other'
    ]);
  });

  it('counts the places not found beyond three', () => {
    expect(importTold({ ...NOTHING_TOLD, notFound: ['A', 'B', 'C', 'D', 'E'] })).toStrictEqual([
      '5 places not found, not added: A, B, C… and 2 others'
    ]);
  });

  it('tells the notes are not kept, then the lists missing', () => {
    expect(importTold({ notFound: [], noted: true, listsMissing: true })).toStrictEqual([
      'Your Google notes are not kept.',
      'Your lists are not in this file: export again and tick “Saved” too.'
    ]);
  });
});

describe('the names of an import', () => {
  it('tells where the places come from', () => {
    expect(importedFromText()).toBe('From Google Maps');
  });

  it('names the list of the starred places', () => {
    expect(starredName()).toBe('Starred places');
  });
});
