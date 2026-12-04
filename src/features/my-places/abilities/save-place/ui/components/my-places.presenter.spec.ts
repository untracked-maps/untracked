import { describe, expect, it } from 'vitest';
import type { PlaceList } from '../../../../domain/place-lists';
import type { ListInUse } from '../../domain/lists-in-use';
import { foldedOf, isFoldable, lastDoneText, refusalOf } from './my-places.presenter';

const listNumbered = (number: number): ListInUse => ({
  list: { id: `list-${number}`, name: String(number), icon: 'star', colour: '#E0862F', places: [] }
});

const listsOf = (count: number): readonly ListInUse[] => Array.from({ length: count }, (_, index) => listNumbered(index + 1));

const FAVOURITES: PlaceList = { id: 'favourites', icon: 'heart', colour: '#D63A7A', places: [] };

const addedAgo = (daysAgo: number): string | undefined =>
  lastDoneText({ list: FAVOURITES, lastDone: { done: 'added', daysAgo } });

const openedAgo = (daysAgo: number): string | undefined =>
  lastDoneText({ list: FAVOURITES, lastDone: { done: 'opened', daysAgo } });

describe('the lists of my places', () => {
  it('are all shown up to five', () => {
    expect(foldedOf(listsOf(5), false)).toStrictEqual({ shown: listsOf(5), hidden: 0 });
  });

  it('show four of six, the others hidden', () => {
    expect(foldedOf(listsOf(6), false)).toStrictEqual({ shown: listsOf(4), hidden: 2 });
  });

  it('are all shown once unfolded', () => {
    expect(foldedOf(listsOf(6), true)).toStrictEqual({ shown: listsOf(6), hidden: 0 });
  });

  it('cannot be folded up to five', () => {
    expect(isFoldable(listsOf(5))).toBe(false);
  });

  it('can be folded from six', () => {
    expect(isFoldable(listsOf(6))).toBe(true);
  });
});

describe('the day a place was added to a list', () => {
  it('is today', () => {
    expect(addedAgo(0)).toBe('Place added today');
  });

  it('is yesterday', () => {
    expect(addedAgo(1)).toBe('Place added yesterday');
  });

  it('is a number of days ago', () => {
    expect(addedAgo(2)).toBe('Place added 2 days ago');
  });

  it('is not told when unknown', () => {
    expect(lastDoneText({ list: FAVOURITES })).toBeUndefined();
  });
});

describe('the day a list was opened', () => {
  it('is today', () => {
    expect(openedAgo(0)).toBe('Opened today');
  });

  it('is yesterday', () => {
    expect(openedAgo(1)).toBe('Opened yesterday');
  });

  it('is a number of days ago', () => {
    expect(openedAgo(5)).toBe('Opened 5 days ago');
  });
});

describe('a name typed for a new list', () => {
  it('is accepted when no list bears it', () => {
    expect(refusalOf([{ list: FAVOURITES }], 'Musées', 'Favoris')).toBeUndefined();
  });

  it('is refused when a list bears it, whatever the case and the spaces around', () => {
    expect(refusalOf([listNumbered(1), { list: FAVOURITES }], ' FAVORIS ', 'Favoris')).toBe('A list already bears this name.');
  });
});
