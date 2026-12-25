import { describe, expect, it } from 'vitest';
import type { Place } from '../../../../domain/place';
import { noteOf, statusOf } from './search-status.presenter';

const LOUVRE: Place = {
  id: 'louvre',
  name: 'Musée du Louvre',
  kind: 'museum',
  address: { street: 'Rue de Rivoli', postalCode: '75001', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.3376, latitude: 48.8606 },
  fame: 99
};

describe('status of a search', () => {
  it('is silent while the suggestions are closed', () => {
    expect(statusOf(false, { kind: 'searching', query: 'louvre' })).toBe('');
  });

  it('is silent before the search has a state', () => {
    expect(statusOf(true, undefined)).toBe('');
  });

  it('is silent before the visitor types', () => {
    expect(statusOf(true, { kind: 'idle' })).toBe('');
  });

  it('tells the visitor it is searching', () => {
    expect(statusOf(true, { kind: 'searching', query: 'louvre' })).toBe('Searching…');
  });

  it('tells the visitor a single result is found', () => {
    expect(statusOf(true, { kind: 'found', query: 'louvre', places: [LOUVRE], from: LOUVRE.coordinates })).toBe(
      '1 result found.'
    );
  });

  it('counts the results found', () => {
    expect(
      statusOf(true, {
        kind: 'found',
        query: 'louvre',
        places: [LOUVRE, { ...LOUVRE, id: 'louvre-lens' }],
        from: LOUVRE.coordinates
      })
    ).toBe('2 results found.');
  });

  it('tells the visitor nothing matches the text typed', () => {
    expect(statusOf(true, { kind: 'not-found', query: 'louvre' })).toBe(
      'No result for “louvre”. Try a place name or an address.'
    );
  });

  it('tells the visitor the search is unavailable', () => {
    expect(statusOf(true, { kind: 'unavailable' })).toBe('Search is not available right now. Try again later.');
  });

  it('says nothing is found no more once something else answers the text typed', () => {
    expect(statusOf(true, { kind: 'not-found', query: 'métro le plus proche' }, true)).toBe('');
  });

  it('still tells the visitor it is searching while something else answers', () => {
    expect(statusOf(true, { kind: 'searching', query: 'métro le plus proche' }, true)).toBe('Searching…');
  });
});

describe('status of a search in a zone', () => {
  it('counts the places Enter finds there', () => {
    expect(statusOf(true, { kind: 'not-found', query: 'garcia 11e', inZone: 2 })).toBe('2 results found.');
  });

  it('tells the visitor Enter finds a single place there', () => {
    expect(statusOf(true, { kind: 'not-found', query: 'garcia 11e', inZone: 1 })).toBe('1 result found.');
  });
});

describe('the note under the results', () => {
  it('tells the online search is unavailable', () => {
    expect(noteOf(true, { kind: 'not-found', query: 'louvre', online: 'failed' })).toBe(
      'Online search unavailable: results limited to the places the app knows.'
    );
  });

  it('is empty while the online search answers', () => {
    expect(noteOf(true, { kind: 'not-found', query: 'louvre' })).toBe('');
  });

  it('is empty while the search runs', () => {
    expect(noteOf(true, { kind: 'searching', query: 'louvre' })).toBe('');
  });

  it('is empty before the visitor types', () => {
    expect(noteOf(true, undefined)).toBe('');
  });

  it('is empty while the search is closed', () => {
    expect(noteOf(false, { kind: 'not-found', query: 'louvre', online: 'failed' })).toBe('');
  });
});
