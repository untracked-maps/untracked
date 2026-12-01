import { describe, expect, it } from 'vitest';
import type { Found } from '../../../domain/found';
import type { Place } from '../../../domain/place';
import { bearsEveryWord } from './bearing';
import { type Entered, enteredOf } from './entered-search';

const place = (id: string, name: string): Place => ({
  id,
  name,
  kind: 'bakery',
  address: { postalCode: '75013', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.36, latitude: 48.83 },
  fame: 0
});

const GARCIA = place('garcia', 'Boulangerie Garcia');
const GARCIA_EAST = place('garcia-east', 'Boulangerie Garcia');
const GARCIO = place('garcio', 'Boulangerie Garcio');

const TOLBIAC: Found = {
  id: 'tolbiac',
  name: '12 Rue de Tolbiac',
  kind: 'address',
  address: { postalCode: '75013', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.36, latitude: 48.83 }
};

const search = (query: string, suggestions: readonly Found[], candidates: readonly Found[]): Entered | undefined =>
  enteredOf({ query, category: undefined, suggestions, candidates, bears: bearsEveryWord(query) });

describe('what Enter does', () => {
  it('opens the category the text names', () => {
    expect(
      enteredOf({ query: 'pharmacie', category: 'pharmacies', suggestions: [], candidates: [], bears: () => true })
    ).toEqual({
      kind: 'category',
      category: 'pharmacies'
    });
  });

  it('lists the places that bear every word typed', () => {
    expect(search('garcia', [GARCIA], [GARCIA, GARCIO, GARCIA_EAST])).toEqual({
      kind: 'listed',
      query: 'garcia',
      places: [GARCIA, GARCIA_EAST]
    });
  });

  it('keeps only the places bearing every word, not one of them', () => {
    expect(search('boulangerie garcia', [GARCIA], [GARCIA, GARCIO, GARCIA_EAST])).toEqual({
      kind: 'listed',
      query: 'boulangerie garcia',
      places: [GARCIA, GARCIA_EAST]
    });
  });

  it('lists the places found by a typo when a single one bears every word', () => {
    expect(search('garcia', [GARCIA], [GARCIA, GARCIO])).toEqual({ kind: 'listed', query: 'garcia', places: [GARCIA, GARCIO] });
  });

  it('leaves the addresses out of the list', () => {
    expect(search('garcia', [GARCIA], [TOLBIAC, GARCIA, GARCIA_EAST])).toEqual({
      kind: 'listed',
      query: 'garcia',
      places: [GARCIA, GARCIA_EAST]
    });
  });

  it('opens the address first suggested when fewer than two places bear the text', () => {
    expect(search('12 rue de tolbiac', [TOLBIAC, GARCIA], [GARCIA, GARCIO])).toEqual({ kind: 'opened', found: TOLBIAC });
  });

  it('lists the places bearing the text rather than the address first suggested', () => {
    expect(search('boulangerie garcia', [TOLBIAC], [GARCIA, GARCIA_EAST])).toEqual({
      kind: 'listed',
      query: 'boulangerie garcia',
      places: [GARCIA, GARCIA_EAST]
    });
  });

  it('opens the first suggestion when a single place is found', () => {
    expect(search('garcia', [GARCIA_EAST], [GARCIA])).toEqual({ kind: 'opened', found: GARCIA_EAST });
  });

  it('opens the single place found when nothing is suggested', () => {
    expect(search('garcia', [], [GARCIA])).toEqual({ kind: 'opened', found: GARCIA });
  });

  it('does nothing when nothing is found', () => {
    expect(search('xyzzy', [], [])).toBeUndefined();
  });
});
