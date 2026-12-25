import { expect, it } from 'vitest';
import { broughtInSight } from './step-in-sight';

it('asks for the step under way in the middle of the list', () => {
  const asked: unknown[] = [];

  broughtInSight({
    scrollIntoView: (where): void => {
      asked.push(where);
    }
  });

  expect(asked).toEqual([{ block: 'center' }]);
});
