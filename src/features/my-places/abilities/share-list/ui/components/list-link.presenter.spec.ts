import { describe, expect, it } from 'vitest';
import { incompleteText } from './list-link.presenter';

describe('a link of a list incomplete', () => {
  it('is told so', () => {
    expect(incompleteText()).toBe('This list link is incomplete.');
  });
});
