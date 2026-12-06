import { describe, expect, it } from 'vitest';
import { favouritesName, incompleteText } from './list-link.presenter';

describe('a link incomplete', () => {
  it('is told so for a list', () => {
    expect(incompleteText('list')).toBe('This list link is incomplete.');
  });

  it('is told so for a transfer', () => {
    expect(incompleteText('transfer')).toBe('This transfer link is incomplete.');
  });
});

describe('the favourites in a transfer', () => {
  it('bear the name of the favourites', () => {
    expect(favouritesName()).toBe('Favourites');
  });
});
