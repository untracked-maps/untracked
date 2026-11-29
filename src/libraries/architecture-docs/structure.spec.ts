import { describe, expect, it } from 'vitest';
import { toStructureRules } from './structure';

describe('structure rules', () => {
  it('give each rule of alint with its message', () => {
    expect(toStructureRules({ rules: [{ id: 'src-zones', message: 'src holds four zones' }] })).toEqual([
      { id: 'src-zones', message: 'src holds four zones' }
    ]);
  });

  it('give an empty reason to a rule without a message', () => {
    expect(toStructureRules({ rules: [{ id: 'no-barrel' }] })).toEqual([{ id: 'no-barrel', message: '' }]);
  });
});
